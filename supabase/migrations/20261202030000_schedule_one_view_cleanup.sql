BEGIN;

CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;
CREATE EXTENSION IF NOT EXISTS supabase_vault;

CREATE INDEX one_view_open_pending_idx ON public.one_view_deliveries (opened_at)
  WHERE opened_at IS NOT NULL AND viewed_at IS NULL;

CREATE FUNCTION public.collect_one_view_cleanup_paths()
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
  LEFT JOIN public.one_view_deliveries d ON o.name = d.sender_id::text || '/' || d.id::text
  WHERE o.bucket_id = 'one-view-media'
    AND (
      (d.id IS NULL AND o.created_at <= cutoff - interval '24 hours')
      OR d.viewed_at IS NOT NULL
      OR (d.confirmed_at IS NULL AND d.created_at <= cutoff - interval '24 hours')
      OR d.expires_at <= cutoff
    )
  ORDER BY o.created_at, o.id
  LIMIT 100;
END;
$$;

REVOKE ALL ON FUNCTION public.collect_one_view_cleanup_paths() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.collect_one_view_cleanup_paths() TO service_role;

SELECT cron.schedule(
  'one-view-photo-cleanup',
  '* * * * *',
  $job$
    SELECT net.http_post(
      url := rtrim(project.decrypted_secret, '/') || '/functions/v1/one-view-photo-cleanup',
      headers := jsonb_build_object('Content-Type', 'application/json',
        'x-one-view-cleanup-secret', cleanup.decrypted_secret),
      body := '{}'::jsonb
    )
    FROM vault.decrypted_secrets project
    CROSS JOIN vault.decrypted_secrets cleanup
    WHERE project.name = 'one_view_project_url'
      AND cleanup.name = 'one_view_cleanup_secret'
      AND length(project.decrypted_secret) > 0
      AND length(cleanup.decrypted_secret) > 0;
  $job$
);

COMMIT;
