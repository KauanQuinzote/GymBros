
-- GymBros - Issue #8
-- Segurança por identidade autenticada e isolamento por comunidade.

BEGIN;

-- =========================================================
-- 1. Identidade do perfil autenticado
-- =========================================================

CREATE OR REPLACE FUNCTION public.current_profile_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p.id
  FROM public.profiles p
  WHERE p.auth_user_id = auth.uid()
  LIMIT 1;
$$;

-- =========================================================
-- 2. Verificação de associação à comunidade
-- =========================================================

CREATE OR REPLACE FUNCTION public.is_current_member_of_community(
  p_community_id UUID
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.community_members cm
    WHERE cm.community_id = p_community_id
      AND cm.user_id = public.current_profile_id()
  );
$$;

CREATE OR REPLACE FUNCTION public.shares_community_with_profile(
  p_other_profile_id UUID
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.community_members mine
    INNER JOIN public.community_members other
      ON other.community_id = mine.community_id
    WHERE mine.user_id = public.current_profile_id()
      AND other.user_id = p_other_profile_id
  );
$$;

CREATE OR REPLACE FUNCTION public.is_current_admin_of_community(
  p_community_id UUID
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.community_members cm
    WHERE cm.community_id = p_community_id
      AND cm.user_id = public.current_profile_id()
      AND cm.role = 'admin'
  );
$$;

REVOKE ALL ON FUNCTION public.current_profile_id()
FROM PUBLIC, anon;

REVOKE ALL ON FUNCTION public.is_current_member_of_community(UUID)
FROM PUBLIC, anon;

REVOKE ALL ON FUNCTION public.shares_community_with_profile(UUID)
FROM PUBLIC, anon;

REVOKE ALL ON FUNCTION public.is_current_admin_of_community(UUID)
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.current_profile_id()
TO authenticated;

GRANT EXECUTE ON FUNCTION public.is_current_member_of_community(UUID)
TO authenticated;

GRANT EXECUTE ON FUNCTION public.shares_community_with_profile(UUID)
TO authenticated;

GRANT EXECUTE ON FUNCTION public.is_current_admin_of_community(UUID)
TO authenticated;

-- =========================================================
-- 3. Criar comunidade
-- =========================================================

DROP FUNCTION IF EXISTS public.create_community(TEXT, TEXT, UUID);

CREATE OR REPLACE FUNCTION public.create_community(
  p_name TEXT,
  p_description TEXT DEFAULT NULL
)
RETURNS public.communities
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_profile_id UUID;
  v_created public.communities;
  v_attempt INTEGER;
BEGIN
  v_profile_id := public.current_profile_id();

  IF v_profile_id IS NULL THEN
    RAISE EXCEPTION 'PROFILE_NOT_FOUND';
  END IF;

  IF p_name IS NULL
     OR char_length(btrim(p_name)) NOT BETWEEN 3 AND 50 THEN
    RAISE EXCEPTION 'INVALID_COMMUNITY_NAME';
  END IF;

  IF p_description IS NOT NULL
     AND char_length(p_description) > 140 THEN
    RAISE EXCEPTION 'INVALID_COMMUNITY_DESCRIPTION';
  END IF;

  FOR v_attempt IN 1..5 LOOP
    BEGIN
      INSERT INTO public.communities (
        name,
        description,
        invite_code,
        created_by
      )
      VALUES (
        btrim(p_name),
        NULLIF(btrim(p_description), ''),
        public.generate_invite_code(),
        v_profile_id
      )
      RETURNING * INTO v_created;

      EXIT;

    EXCEPTION WHEN unique_violation THEN
      IF v_attempt = 5 THEN
        RAISE;
      END IF;
    END;
  END LOOP;

  INSERT INTO public.community_members (
    community_id,
    user_id,
    role
  )
  VALUES (
    v_created.id,
    v_profile_id,
    'admin'
  );

  RETURN v_created;
END;
$$;

-- =========================================================
-- 4. Entrar por código de convite
-- =========================================================

DROP FUNCTION IF EXISTS public.join_community(TEXT, UUID);

CREATE OR REPLACE FUNCTION public.join_community(
  p_invite_code TEXT
)
RETURNS public.communities
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_profile_id UUID;
  v_target public.communities;
BEGIN
  v_profile_id := public.current_profile_id();

  IF v_profile_id IS NULL THEN
    RAISE EXCEPTION 'PROFILE_NOT_FOUND';
  END IF;

  IF p_invite_code IS NULL OR btrim(p_invite_code) = '' THEN
    RAISE EXCEPTION 'INVALID_INVITE_CODE';
  END IF;

  SELECT *
  INTO v_target
  FROM public.communities
  WHERE invite_code = upper(
    regexp_replace(btrim(p_invite_code), '\s', '', 'g')
  );

  IF NOT FOUND THEN
    RAISE EXCEPTION 'INVALID_INVITE_CODE';
  END IF;

  INSERT INTO public.community_members (
    community_id,
    user_id,
    role
  )
  VALUES (
    v_target.id,
    v_profile_id,
    'member'
  )
  ON CONFLICT (community_id, user_id) DO NOTHING;

  RETURN v_target;
END;
$$;

-- =========================================================
-- 5. Sair da comunidade
-- =========================================================

CREATE OR REPLACE FUNCTION public.leave_community(
  p_community_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_profile_id UUID;
BEGIN
  v_profile_id := public.current_profile_id();

  IF v_profile_id IS NULL THEN
    RAISE EXCEPTION 'PROFILE_NOT_FOUND';
  END IF;

  DELETE FROM public.community_members
  WHERE community_id = p_community_id
    AND user_id = v_profile_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'COMMUNITY_MEMBERSHIP_NOT_FOUND';
  END IF;
END;
$$;

-- =========================================================
-- 6. Permissões das RPCs
-- =========================================================

REVOKE ALL ON FUNCTION public.create_community(TEXT, TEXT)
FROM PUBLIC, anon;

REVOKE ALL ON FUNCTION public.join_community(TEXT)
FROM PUBLIC, anon;

REVOKE ALL ON FUNCTION public.leave_community(UUID)
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.create_community(TEXT, TEXT)
TO authenticated;

GRANT EXECUTE ON FUNCTION public.join_community(TEXT)
TO authenticated;

GRANT EXECUTE ON FUNCTION public.leave_community(UUID)
TO authenticated;

-- =========================================================
-- 7. Remover políticas públicas antigas
-- =========================================================

DROP POLICY IF EXISTS "Allow public access on profiles"
ON public.profiles;

DROP POLICY IF EXISTS "Allow public access on routines"
ON public.routines;

DROP POLICY IF EXISTS "Allow public access on workout_sessions"
ON public.workout_sessions;

DROP POLICY IF EXISTS "Allow public access on workout_logs"
ON public.workout_logs;

DROP POLICY IF EXISTS "Allow public access on communities"
ON public.communities;

DROP POLICY IF EXISTS "Allow public access on community_members"
ON public.community_members;

-- =========================================================
-- 8. PROFILES
-- Próprio perfil e perfis da mesma comunidade.
-- =========================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY profiles_select_community
ON public.profiles
FOR SELECT TO authenticated
USING (
  id = public.current_profile_id()
  OR public.shares_community_with_profile(id)
);

CREATE POLICY profiles_update_own
ON public.profiles
FOR UPDATE TO authenticated
USING (id = public.current_profile_id())
WITH CHECK (id = public.current_profile_id());

-- =========================================================
-- 9. COMMUNITIES
-- Apenas membros podem visualizar.
-- =========================================================

ALTER TABLE public.communities ENABLE ROW LEVEL SECURITY;

CREATE POLICY communities_select_member
ON public.communities
FOR SELECT TO authenticated
USING (
  public.is_current_member_of_community(id)
);

CREATE POLICY communities_update_admin
ON public.communities
FOR UPDATE TO authenticated
USING (
  public.is_current_admin_of_community(id)
)
WITH CHECK (
  public.is_current_admin_of_community(id)
);

CREATE POLICY communities_delete_admin
ON public.communities
FOR DELETE TO authenticated
USING (
  public.is_current_admin_of_community(id)
);

-- =========================================================
-- 10. COMMUNITY MEMBERS
-- Somente membros da comunidade podem consultar.
-- Escrita realizada pelas RPCs SECURITY DEFINER.
-- =========================================================

ALTER TABLE public.community_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY community_members_select_member
ON public.community_members
FOR SELECT TO authenticated
USING (
  public.is_current_member_of_community(community_id)
);

REVOKE INSERT, UPDATE, DELETE
ON public.community_members
FROM anon, authenticated;

-- =========================================================
-- 11. ROUTINES
-- Leitura compartilhada na comunidade.
-- Escrita somente pelo proprietário.
-- =========================================================

ALTER TABLE public.routines ENABLE ROW LEVEL SECURITY;

CREATE POLICY routines_select_community
ON public.routines
FOR SELECT TO authenticated
USING (
  created_by = public.current_profile_id()
  OR public.shares_community_with_profile(created_by)
);

CREATE POLICY routines_insert_owner
ON public.routines
FOR INSERT TO authenticated
WITH CHECK (
  created_by = public.current_profile_id()
);

CREATE POLICY routines_update_owner
ON public.routines
FOR UPDATE TO authenticated
USING (
  created_by = public.current_profile_id()
)
WITH CHECK (
  created_by = public.current_profile_id()
);

CREATE POLICY routines_delete_owner
ON public.routines
FOR DELETE TO authenticated
USING (
  created_by = public.current_profile_id()
);

-- =========================================================
-- 12. WORKOUT SESSIONS
-- Treinos individuais, histórico compartilhado na comunidade.
-- Escrita somente pelo proprietário.
-- =========================================================

ALTER TABLE public.workout_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY workout_sessions_select_community
ON public.workout_sessions
FOR SELECT TO authenticated
USING (
  user_id = public.current_profile_id()
  OR public.shares_community_with_profile(user_id)
);

CREATE POLICY workout_sessions_insert_owner
ON public.workout_sessions
FOR INSERT TO authenticated
WITH CHECK (
  user_id = public.current_profile_id()
);

CREATE POLICY workout_sessions_update_owner
ON public.workout_sessions
FOR UPDATE TO authenticated
USING (
  user_id = public.current_profile_id()
)
WITH CHECK (
  user_id = public.current_profile_id()
);

CREATE POLICY workout_sessions_delete_owner
ON public.workout_sessions
FOR DELETE TO authenticated
USING (
  user_id = public.current_profile_id()
);

-- =========================================================
-- 13. WORKOUT LOGS
-- Acesso condicionado à sessão proprietária.
-- =========================================================

ALTER TABLE public.workout_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY workout_logs_select_community
ON public.workout_logs
FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.workout_sessions ws
    WHERE ws.id = workout_logs.session_id
      AND (
        ws.user_id = public.current_profile_id()
        OR public.shares_community_with_profile(ws.user_id)
      )
  )
);

CREATE POLICY workout_logs_insert_owner
ON public.workout_logs
FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.workout_sessions ws
    WHERE ws.id = workout_logs.session_id
      AND ws.user_id = public.current_profile_id()
  )
);

CREATE POLICY workout_logs_update_owner
ON public.workout_logs
FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.workout_sessions ws
    WHERE ws.id = workout_logs.session_id
      AND ws.user_id = public.current_profile_id()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.workout_sessions ws
    WHERE ws.id = workout_logs.session_id
      AND ws.user_id = public.current_profile_id()
  )
);

CREATE POLICY workout_logs_delete_owner
ON public.workout_logs
FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.workout_sessions ws
    WHERE ws.id = workout_logs.session_id
      AND ws.user_id = public.current_profile_id()
  )
);

COMMIT;
