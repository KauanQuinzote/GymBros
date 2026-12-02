BEGIN;

CREATE TABLE public.one_view_community_sends (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  community_id uuid NOT NULL REFERENCES public.communities(id) ON DELETE CASCADE,
  request_id text NOT NULL CHECK (request_id ~ '^[a-z0-9-]{16,80}$'),
  created_at timestamptz NOT NULL DEFAULT now(),
  confirmed_at timestamptz,
  expires_at timestamptz,
  UNIQUE (sender_id, request_id)
);
ALTER TABLE public.one_view_community_sends ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.one_view_community_sends FROM PUBLIC, anon, authenticated;

ALTER TABLE public.one_view_deliveries ADD COLUMN community_send_id uuid
  REFERENCES public.one_view_community_sends(id) ON DELETE CASCADE;
CREATE UNIQUE INDEX one_view_community_recipient_idx
  ON public.one_view_deliveries (community_send_id, recipient_id) WHERE community_send_id IS NOT NULL;

CREATE FUNCTION public.reserve_one_view_community_photo(p_community_id uuid, p_request_id text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  sender uuid := public.current_profile_id();
  delivery public.one_view_community_sends;
  object_path text;
BEGIN
  IF sender IS NULL OR NOT public.is_current_member_of_community(p_community_id) THEN
    RAISE EXCEPTION 'Comunidade indisponível';
  END IF;
  INSERT INTO public.one_view_community_sends (sender_id, community_id, request_id)
  VALUES (sender, p_community_id, p_request_id)
  ON CONFLICT (sender_id, request_id) DO NOTHING;

  SELECT * INTO STRICT delivery FROM public.one_view_community_sends s
  WHERE s.sender_id = sender AND s.request_id = p_request_id;
  IF delivery.community_id <> p_community_id THEN RAISE EXCEPTION 'Pedido associado a outra comunidade'; END IF;
  IF delivery.confirmed_at IS NOT NULL THEN RETURN jsonb_build_object('state', 'confirmed'); END IF;
  IF delivery.created_at <= now() - interval '24 hours' THEN RAISE EXCEPTION 'Envio expirado'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.community_members m
    WHERE m.community_id = p_community_id AND m.user_id <> sender) THEN
    RAISE EXCEPTION 'A comunidade não tem outros destinatários';
  END IF;
  object_path := sender::text || '/' || delivery.id::text;
  IF EXISTS (SELECT 1 FROM storage.objects WHERE bucket_id = 'one-view-media' AND name = object_path) THEN
    RETURN jsonb_build_object('state', 'uploaded');
  END IF;
  RETURN jsonb_build_object('state', 'pending', 'storagePath', object_path);
END;
$$;

CREATE OR REPLACE FUNCTION public.can_upload_one_view_photo(p_path text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.one_view_deliveries d
    WHERE d.sender_id = public.current_profile_id()
      AND d.community_send_id IS NULL
      AND d.sender_id::text || '/' || d.id::text = p_path
      AND d.confirmed_at IS NULL AND d.created_at > now() - interval '24 hours'
      AND public.shares_community_with_profile(d.recipient_id)
  ) OR EXISTS (
    SELECT 1 FROM public.one_view_community_sends s
    WHERE s.sender_id = public.current_profile_id()
      AND s.sender_id::text || '/' || s.id::text = p_path
      AND s.confirmed_at IS NULL AND s.created_at > now() - interval '24 hours'
      AND public.is_current_member_of_community(s.community_id)
  );
$$;

CREATE FUNCTION public.confirm_one_view_community_photo(p_request_id text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  sender uuid := public.current_profile_id();
  delivery public.one_view_community_sends;
BEGIN
  SELECT * INTO STRICT delivery FROM public.one_view_community_sends s
  WHERE s.sender_id = sender AND s.request_id = p_request_id FOR UPDATE;

  IF delivery.confirmed_at IS NOT NULL THEN RETURN; END IF;
  IF delivery.created_at <= now() - interval '24 hours'
    OR NOT public.is_current_member_of_community(delivery.community_id) THEN
    RAISE EXCEPTION 'Comunidade ou envio indisponível';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM storage.objects WHERE bucket_id = 'one-view-media'
    AND name = sender::text || '/' || delivery.id::text) THEN
    RAISE EXCEPTION 'Foto ainda não enviada';
  END IF;

  INSERT INTO public.one_view_deliveries
    (sender_id, recipient_id, request_id, community_send_id, confirmed_at, expires_at)
  SELECT sender, m.user_id, 'community-' || gen_random_uuid()::text, delivery.id, now(), 'infinity'::timestamptz
  FROM public.community_members m
  WHERE m.community_id = delivery.community_id AND m.user_id <> sender;

  IF NOT FOUND THEN RAISE EXCEPTION 'A comunidade não tem outros destinatários'; END IF;
  UPDATE public.one_view_community_sends SET confirmed_at = now(), expires_at = 'infinity'::timestamptz
  WHERE id = delivery.id;
END;
$$;

CREATE FUNCTION public.can_read_one_view_send(p_send_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM public.one_view_community_sends s
    WHERE s.id = p_send_id AND public.is_current_member_of_community(s.community_id));
$$;

DROP POLICY one_view_recipient_read ON public.one_view_deliveries;
CREATE POLICY one_view_recipient_read ON public.one_view_deliveries FOR SELECT TO authenticated
USING (recipient_id = public.current_profile_id() AND confirmed_at IS NOT NULL AND
  (community_send_id IS NULL OR public.can_read_one_view_send(community_send_id)));

CREATE OR REPLACE FUNCTION public.claim_one_view_photo(p_delivery_id uuid)
RETURNS TABLE (object_path text, deadline timestamptz)
LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = ''
AS $$
  UPDATE public.one_view_deliveries d SET opened_at = statement_timestamp()
  WHERE d.id = p_delivery_id AND d.recipient_id = public.current_profile_id()
    AND d.confirmed_at IS NOT NULL AND d.expires_at > statement_timestamp()
    AND d.opened_at IS NULL AND d.viewed_at IS NULL
    AND (d.community_send_id IS NULL OR public.can_read_one_view_send(d.community_send_id))
  RETURNING d.sender_id::text || '/' || COALESCE(d.community_send_id, d.id)::text,
    LEAST(d.expires_at, d.opened_at + interval '10 seconds');
$$;

CREATE OR REPLACE FUNCTION public.consume_one_view_photo(p_delivery_id uuid)
RETURNS text LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = ''
AS $$
  UPDATE public.one_view_deliveries d
  SET viewed_at = COALESCE(d.viewed_at, LEAST(now(), d.expires_at, d.opened_at + interval '10 seconds'))
  WHERE d.id = p_delivery_id AND d.recipient_id = public.current_profile_id() AND d.opened_at IS NOT NULL
  RETURNING CASE WHEN d.community_send_id IS NULL THEN d.sender_id::text || '/' || d.id::text END;
$$;

REVOKE ALL ON FUNCTION public.reserve_one_view_community_photo(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.confirm_one_view_community_photo(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.can_read_one_view_send(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reserve_one_view_community_photo(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_one_view_community_photo(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_read_one_view_send(uuid) TO authenticated;


CREATE OR REPLACE FUNCTION public.collect_one_view_cleanup_paths()
RETURNS TABLE (object_path text)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  cutoff timestamptz := statement_timestamp();
BEGIN
  WITH expired_openings AS (
    SELECT d.id
    FROM public.one_view_deliveries d
    WHERE d.opened_at IS NOT NULL AND d.viewed_at IS NULL
      AND LEAST(d.expires_at, d.opened_at + interval '10 seconds') <= cutoff
    ORDER BY d.opened_at, d.id
    LIMIT 100
    FOR UPDATE OF d SKIP LOCKED
  )
  UPDATE public.one_view_deliveries d
  SET viewed_at = LEAST(d.expires_at, d.opened_at + interval '10 seconds')
  FROM expired_openings e
  WHERE d.id = e.id;

  RETURN QUERY
  SELECT o.name
  FROM storage.objects o
  LEFT JOIN public.one_view_deliveries d ON d.community_send_id IS NULL
    AND o.name = d.sender_id::text || '/' || d.id::text
  LEFT JOIN public.one_view_community_sends s ON o.name = s.sender_id::text || '/' || s.id::text
  WHERE o.bucket_id = 'one-view-media'
    AND (
      (d.id IS NULL AND s.id IS NULL AND o.created_at <= cutoff - interval '24 hours')
      OR d.viewed_at IS NOT NULL
      OR (d.confirmed_at IS NULL AND d.created_at <= cutoff - interval '24 hours')
      OR d.expires_at <= cutoff
      OR (s.id IS NOT NULL AND s.confirmed_at IS NULL AND s.created_at <= cutoff - interval '24 hours')
      OR s.expires_at <= cutoff
      OR (s.confirmed_at IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.one_view_deliveries consumed
        WHERE consumed.community_send_id = s.id AND consumed.viewed_at IS NOT NULL
      ) AND NOT EXISTS (
        SELECT 1 FROM public.one_view_deliveries child
        WHERE child.community_send_id = s.id AND child.viewed_at IS NULL AND child.expires_at > cutoff
          AND (
            (child.opened_at IS NOT NULL AND child.opened_at + interval '10 seconds' > cutoff)
            OR (child.opened_at IS NULL AND EXISTS (
              SELECT 1 FROM public.community_members member
              WHERE member.community_id = s.community_id AND member.user_id = child.recipient_id
            ))
          )
      ))
    )
  ORDER BY o.created_at, o.id
  LIMIT 100;
END;
$$;

COMMIT;
