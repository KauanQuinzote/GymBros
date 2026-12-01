
-- GymBros - Cadastro unificado (Issue #8)
-- Cria automaticamente o perfil quando uma conta Auth é criada.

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
  v_pin TEXT;
  v_color TEXT;
BEGIN
  v_name := NULLIF(
    BTRIM(NEW.raw_user_meta_data ->> 'name'), ''
  );

  v_pin := NEW.raw_user_meta_data ->> 'pin_code';
  v_color := NEW.raw_user_meta_data ->> 'avatar_color';

  IF v_name IS NULL THEN
    RAISE EXCEPTION 'PROFILE_NAME_REQUIRED';
  END IF;

  IF v_pin !~ '^[0-9]{4}$' THEN
    RAISE EXCEPTION 'INVALID_PROFILE_PIN';
  END IF;

  IF v_color NOT IN (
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
    pin_code,
    email
  )
  VALUES (
    NEW.id,
    v_name,
    v_initials,
    v_color,
    v_pin,
    NEW.email
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_gymbros_auth_user_created
ON auth.users;

CREATE TRIGGER on_gymbros_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_gymbros_user();

COMMIT;
