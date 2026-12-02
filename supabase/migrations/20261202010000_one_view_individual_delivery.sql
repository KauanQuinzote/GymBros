BEGIN;

CREATE TABLE public.one_view_deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipient_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  request_id text NOT NULL CHECK (request_id ~ '^[a-z0-9-]{16,80}$'),
  created_at timestamptz NOT NULL DEFAULT now(),
  confirmed_at timestamptz,
  expires_at timestamptz,
  viewed_at timestamptz,
  UNIQUE (sender_id, request_id),
  CHECK (sender_id <> recipient_id)
);

CREATE INDEX one_view_recipient_inbox_idx ON public.one_view_deliveries (recipient_id, confirmed_at DESC)
  WHERE confirmed_at IS NOT NULL AND viewed_at IS NULL;

ALTER TABLE public.one_view_deliveries ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.one_view_deliveries FROM PUBLIC, anon, authenticated;
GRANT SELECT (id, sender_id, recipient_id, confirmed_at, expires_at, viewed_at)
  ON public.one_view_deliveries TO authenticated;

CREATE POLICY one_view_recipient_read ON public.one_view_deliveries
  FOR SELECT TO authenticated
  USING (recipient_id = public.current_profile_id() AND confirmed_at IS NOT NULL);

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('one-view-media', 'one-view-media', false, 10485760,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']);

CREATE FUNCTION public.can_upload_one_view_photo(p_path text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.one_view_deliveries d
    WHERE d.sender_id = public.current_profile_id()
      AND d.sender_id::text || '/' || d.id::text = p_path
      AND d.confirmed_at IS NULL AND d.created_at > now() - interval '24 hours'
      AND public.shares_community_with_profile(d.recipient_id)
  );
$$;

CREATE POLICY one_view_sender_upload ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'one-view-media' AND public.can_upload_one_view_photo(name));

CREATE FUNCTION public.reserve_one_view_photo(p_recipient_id uuid, p_request_id text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  sender uuid := public.current_profile_id();
  delivery public.one_view_deliveries;
  object_path text;
BEGIN
  IF sender IS NULL OR p_recipient_id IS NULL OR sender = p_recipient_id
    OR NOT public.shares_community_with_profile(p_recipient_id) THEN
    RAISE EXCEPTION 'Destinatário indisponível';
  END IF;

  INSERT INTO public.one_view_deliveries (sender_id, recipient_id, request_id)
  VALUES (sender, p_recipient_id, p_request_id)
  ON CONFLICT (sender_id, request_id) DO NOTHING;

  SELECT * INTO STRICT delivery FROM public.one_view_deliveries d
  WHERE d.sender_id = sender AND d.request_id = p_request_id;

  IF delivery.recipient_id <> p_recipient_id THEN
    RAISE EXCEPTION 'Pedido associado a outro destinatário';
  END IF;
  IF delivery.confirmed_at IS NOT NULL THEN
    RETURN jsonb_build_object('state', 'confirmed');
  END IF;
  IF delivery.created_at <= now() - interval '24 hours' THEN
    RAISE EXCEPTION 'Envio expirado';
  END IF;

  object_path := sender::text || '/' || delivery.id::text;
  IF EXISTS (SELECT 1 FROM storage.objects WHERE bucket_id = 'one-view-media' AND name = object_path) THEN
    RETURN jsonb_build_object('state', 'uploaded');
  END IF;
  RETURN jsonb_build_object('state', 'pending', 'storagePath', object_path);
END;
$$;

CREATE FUNCTION public.confirm_one_view_photo(p_request_id text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  sender uuid := public.current_profile_id();
  delivery public.one_view_deliveries;
BEGIN
  SELECT * INTO STRICT delivery FROM public.one_view_deliveries d
  WHERE d.sender_id = sender AND d.request_id = p_request_id FOR UPDATE;

  IF delivery.confirmed_at IS NOT NULL THEN RETURN; END IF;
  IF delivery.created_at <= now() - interval '24 hours'
    OR NOT public.shares_community_with_profile(delivery.recipient_id) THEN
    RAISE EXCEPTION 'Destinatário ou envio indisponível';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM storage.objects WHERE bucket_id = 'one-view-media'
      AND name = sender::text || '/' || delivery.id::text
  ) THEN
    RAISE EXCEPTION 'Foto ainda não enviada';
  END IF;

  UPDATE public.one_view_deliveries SET confirmed_at = now(), expires_at = 'infinity'::timestamptz
  WHERE id = delivery.id;
END;
$$;

REVOKE ALL ON FUNCTION public.can_upload_one_view_photo(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.reserve_one_view_photo(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.confirm_one_view_photo(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_upload_one_view_photo(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_one_view_photo(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_one_view_photo(text) TO authenticated;

COMMIT;
