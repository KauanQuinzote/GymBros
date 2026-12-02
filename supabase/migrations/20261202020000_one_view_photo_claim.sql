BEGIN;

ALTER TABLE public.one_view_deliveries ADD COLUMN opened_at timestamptz;

CREATE FUNCTION public.claim_one_view_photo(p_delivery_id uuid)
RETURNS TABLE (object_path text, deadline timestamptz)
LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = ''
AS $$
  UPDATE public.one_view_deliveries d
  SET opened_at = statement_timestamp()
  WHERE d.id = p_delivery_id
    AND d.recipient_id = public.current_profile_id()
    AND d.confirmed_at IS NOT NULL AND d.expires_at > statement_timestamp()
    AND d.opened_at IS NULL AND d.viewed_at IS NULL
  RETURNING d.sender_id::text || '/' || d.id::text,
    LEAST(d.expires_at, d.opened_at + interval '10 seconds');
$$;

CREATE FUNCTION public.consume_one_view_photo(p_delivery_id uuid)
RETURNS text LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = ''
AS $$
  UPDATE public.one_view_deliveries d
  SET viewed_at = COALESCE(d.viewed_at, LEAST(now(), d.expires_at, d.opened_at + interval '10 seconds'))
  WHERE d.id = p_delivery_id
    AND d.recipient_id = public.current_profile_id()
    AND d.opened_at IS NOT NULL
  RETURNING d.sender_id::text || '/' || d.id::text;
$$;

REVOKE ALL ON FUNCTION public.claim_one_view_photo(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.consume_one_view_photo(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_one_view_photo(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.consume_one_view_photo(uuid) TO authenticated;

GRANT SELECT (opened_at) ON public.one_view_deliveries TO authenticated;

COMMIT;
