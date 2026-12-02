-- GymBros - Remove exigência de pin_code no trigger de signup
-- O login foi migrado de PIN para Email Auth.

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
BEGIN
  v_name := NULLIF(
    BTRIM(NEW.raw_user_meta_data ->> 'name'), ''
  );

  v_color := NEW.raw_user_meta_data ->> 'avatar_color';

  IF v_name IS NULL THEN
    RAISE EXCEPTION 'PROFILE_NAME_REQUIRED';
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
