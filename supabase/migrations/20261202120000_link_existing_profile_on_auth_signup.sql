-- GymBros - Vincula perfil legado existente no signup
-- Evita erro 500 (profiles_email_key) quando um usuário com perfil legado
-- (auth_user_id IS NULL) cria sua conta via Supabase Auth.

BEGIN;

CREATE OR REPLACE FUNCTION public.handle_new_gymbros_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_name TEXT;
  v_initials TEXT;
  v_color TEXT;
  v_existing_id UUID;
  v_existing_auth_id UUID;
BEGIN
  IF NEW.email IS NOT NULL AND BTRIM(NEW.email) <> '' THEN
    SELECT p.id, p.auth_user_id
      INTO v_existing_id, v_existing_auth_id
    FROM public.profiles AS p
    WHERE lower(btrim(p.email)) = lower(btrim(NEW.email))
    LIMIT 1
    FOR UPDATE;

    IF v_existing_id IS NOT NULL THEN
      IF v_existing_auth_id IS NOT NULL AND v_existing_auth_id <> NEW.id THEN
        RAISE EXCEPTION 'PROFILE_ALREADY_LINKED';
      END IF;

      UPDATE public.profiles
      SET auth_user_id = NEW.id,
          email = NEW.email
      WHERE id = v_existing_id
        AND auth_user_id IS NULL;

      RETURN NEW;
    END IF;
  END IF;

  v_name := NULLIF(
    BTRIM(NEW.raw_user_meta_data ->> 'name'), ''
  );

  v_color := NEW.raw_user_meta_data ->> 'avatar_color';

  IF v_name IS NULL THEN
    RAISE EXCEPTION 'PROFILE_NAME_REQUIRED';
  END IF;

  IF v_color IS NULL OR v_color NOT IN (
    '#0A84FF',
    '#30D158',
    '#FF9F0A',
    '#BF5AF2',
    '#FF375F',
    '#64D2FF'
  ) THEN
    RAISE EXCEPTION 'INVALID_AVATAR_COLOR';
  END IF;

  v_initials := COALESCE(
    NULLIF(NEW.raw_user_meta_data ->> 'initials', ''),
    UPPER(LEFT(v_name, 2))
  );

  INSERT INTO public.profiles (
    auth_user_id,
    name,
    initials,
    avatar_color,
    email
  )
  VALUES (
    NEW.id,
    v_name,
    v_initials,
    v_color,
    NEW.email
  );

  RETURN NEW;
END;
$$;

COMMIT;
