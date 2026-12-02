import { createClient } from 'npm:@supabase/supabase-js@2.116.0';

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control': 'no-store',
};

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (request.method !== 'POST') return new Response(null, { status: 405, headers });

  const authorization = request.headers.get('Authorization');
  if (!authorization) return new Response(null, { status: 401, headers });

  const payload = await request.json().catch(() => null);
  const deliveryId = payload?.deliveryId;
  const action = payload?.action;
  if (typeof deliveryId !== 'string' ||
      !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(deliveryId) ||
      (action !== 'open' && action !== 'close')) {
    return new Response(null, { status: 400, headers });
  }

  const url = Deno.env.get('SUPABASE_URL');
  const anon = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceRole = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !anon || !serviceRole) return new Response(null, { status: 500, headers });

  const user = createClient(url, anon, { global: { headers: { Authorization: authorization } } });
  const admin = createClient(url, serviceRole);
  const storage = admin.storage.from('one-view-media');

  if (action === 'close') {
    const { data: path, error } = await user.rpc('consume_one_view_photo', { p_delivery_id: deliveryId });
    if (error) return new Response(null, { status: 403, headers });
    if (path) {
      const { error: removalError } = await storage.remove([path]);
      if (removalError) return new Response(null, { status: 503, headers });
    }
    return Response.json({ consumed: true }, { headers });
  }

  const { data, error } = await user.rpc('claim_one_view_photo', { p_delivery_id: deliveryId });
  const claim = data?.[0];
  if (error || !claim) return new Response(null, { status: 409, headers });

  const deadline = Date.parse(claim.deadline);
  const ttl = Math.floor((deadline - Date.now()) / 1000);
  if (ttl < 1) return new Response(null, { status: 410, headers });
  const signed = await storage.createSignedUrl(claim.object_path, ttl);
  const remainingMs = Math.min(10000, deadline - Date.now());
  if (signed.error || !signed.data || remainingMs <= 0) {
    return new Response(null, { status: 503, headers });
  }
  return Response.json({ url: signed.data.signedUrl, remainingMs }, { headers });
});
