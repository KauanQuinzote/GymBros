import { timingSafeEqual } from 'node:crypto';
import { createClient } from 'npm:@supabase/supabase-js@2.116.0';
import { cleanExpiredPhotos } from './cleanup.mjs';

function validSecret(request, secret) {
  const supplied = request.headers.get('x-one-view-cleanup-secret');
  if (!supplied || !secret) return false;
  const encoder = new TextEncoder();
  const given = encoder.encode(supplied);
  const expected = encoder.encode(secret);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

Deno.serve(async (request) => {
  if (request.method !== 'POST') return new Response(null, { status: 405 });
  if (!validSecret(request, Deno.env.get('ONE_VIEW_CLEANUP_SECRET'))) {
    return new Response(null, { status: 401 });
  }

  const url = Deno.env.get('SUPABASE_URL');
  const serviceRole = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !serviceRole) return new Response(null, { status: 500 });

  const client = createClient(url, serviceRole);
  const storage = client.storage.from('one-view-media');
  try {
    const result = await cleanExpiredPhotos({
      async list() {
        const { data, error } = await client.rpc('collect_one_view_cleanup_paths');
        if (error) throw error;
        return data.map(({ object_path }) => object_path);
      },
      async remove(path) {
        const { error } = await storage.remove([path]);
        if (error) throw error;
      },
    });
    if (result.failed) console.error('One-view storage cleanup failed', result);
    return Response.json(result, { status: result.failed ? 503 : 200 });
  } catch {
    console.error('Could not collect one-view cleanup paths');
    return new Response(null, { status: 503 });
  }
});
