import { z } from 'zod';
import { supabase } from '../../shared/services/supabaseClient';
import { createIndividualPhotoSender } from './sendIndividualPhoto';
import type { CapturedPhoto } from './photoCapture';

const bucket = 'one-view-media';
const reservationSchema = z.discriminatedUnion('state', [
  z.object({ state: z.literal('pending'), storagePath: z.string().min(1) }),
  z.object({ state: z.literal('uploaded') }),
  z.object({ state: z.literal('confirmed') }),
]);

export function sendOneViewPhoto(recipientId: string, requestId: string, photo: CapturedPhoto) {
  return sendPhoto('individual', recipientId, requestId, photo);
}

export function sendOneViewCommunityPhoto(communityId: string, requestId: string, photo: CapturedPhoto) {
  return sendPhoto('community', communityId, requestId, photo);
}

async function sendPhoto(target: 'individual' | 'community', destinationId: string, requestId: string, photo: CapturedPhoto) {
  const client = supabase;
  if (!client) throw new Error('Supabase indisponível');

  const send = createIndividualPhotoSender({
    async reserve(request) {
      const { data, error } = target === 'community'
        ? await client.rpc('reserve_one_view_community_photo', {
            p_community_id: request.recipientId, p_request_id: request.requestId,
          })
        : await client.rpc('reserve_one_view_photo', {
            p_recipient_id: request.recipientId, p_request_id: request.requestId,
          });
      if (error) throw error;
      return reservationSchema.parse(data);
    },
    async upload(storagePath, selectedPhoto) {
      const response = await fetch(selectedPhoto.uri);
      if (!response.ok && response.status !== 0) throw new Error('Falha ao ler a foto');
      const contentType = selectedPhoto.mimeType ?? response.headers.get('content-type') ?? 'image/jpeg';
      const { error } = await client.storage.from(bucket).upload(storagePath, await response.arrayBuffer(), {
        contentType,
        upsert: false,
        cacheControl: '0',
      });
      if (error) throw error;
    },
    async confirm(id) {
      const { error } = await client.rpc(target === 'community' ? 'confirm_one_view_community_photo' : 'confirm_one_view_photo', { p_request_id: id });
      if (error) throw error;
    },
  });

  await send({ recipientId: destinationId, requestId, photo });
}
