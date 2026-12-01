
-- GymBros - Issue #8
-- Vincula o usuário autenticado ao perfil legado pelo e-mail verificado.
-- Não aceita profile_id ou user_id fornecidos pelo cliente.

BEGIN;

CREATE OR REPLACE FUNCTION public.link_profile_to_authenticated_user()
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_auth_user_id UUID;
  v_email TEXT;
  v_profile_id UUID;
  v_linked_user_id UUID;
  v_match_count INTEGER;
  v_updated_count INTEGER;
BEGIN
  -- Identidade obtida exclusivamente da sessão autenticada.
  v_auth_user_id := auth.uid();

  IF v_auth_user_id IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED';
  END IF;

  -- Exige e-mail confirmado no Supabase Auth.
  SELECT u.email
    INTO v_email
  FROM auth.users AS u
  WHERE u.id = v_auth_user_id
    AND u.email_confirmed_at IS NOT NULL;

  IF v_email IS NULL THEN
    RAISE EXCEPTION 'EMAIL_NOT_VERIFIED';
  END IF;

  -- Login repetido: preserva o vínculo já existente.
  SELECT p.id
    INTO v_profile_id
  FROM public.profiles AS p
  WHERE p.auth_user_id = v_auth_user_id;

  IF v_profile_id IS NOT NULL THEN
    RETURN v_profile_id;
  END IF;

  -- Localiza perfis pelo e-mail, ignorando espaços e maiúsculas.
  SELECT COUNT(*)
    INTO v_match_count
  FROM public.profiles AS p
  WHERE lower(btrim(p.email)) = lower(btrim(v_email));

  IF v_match_count = 0 THEN
    RAISE EXCEPTION 'PROFILE_NOT_FOUND';
  END IF;

  IF v_match_count > 1 THEN
    RAISE EXCEPTION 'PROFILE_EMAIL_AMBIGUOUS';
  END IF;

  SELECT p.id, p.auth_user_id
    INTO v_profile_id, v_linked_user_id
  FROM public.profiles AS p
  WHERE lower(btrim(p.email)) = lower(btrim(v_email));

  IF v_linked_user_id IS NOT NULL THEN
    RAISE EXCEPTION 'PROFILE_ALREADY_LINKED';
  END IF;

  -- A condição impede sobrescrever um vínculo concorrente.
  UPDATE public.profiles
  SET auth_user_id = v_auth_user_id
  WHERE id = v_profile_id
    AND auth_user_id IS NULL;

  GET DIAGNOSTICS v_updated_count = ROW_COUNT;

  IF v_updated_count <> 1 THEN
    RAISE EXCEPTION 'PROFILE_LINK_CONFLICT';
  END IF;

  RETURN v_profile_id;
END;
$$;

-- Somente usuários autenticados podem executar a função.
REVOKE ALL ON FUNCTION
  public.link_profile_to_authenticated_user()
  FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION
  public.link_profile_to_authenticated_user()
  TO authenticated;

COMMIT;
