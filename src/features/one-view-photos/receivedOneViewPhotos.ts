import { z } from 'zod';
import { supabase } from '../../shared/services/supabaseClient';

const receivedPhotoSchema = z.object({ id: z.string().uuid(), sender_id: z.string().uuid() });
export type ReceivedOneViewPhoto = z.infer<typeof receivedPhotoSchema>;

export async function listReceivedOneViewPhotos(recipientId: string): Promise<ReceivedOneViewPhoto[]> {
  if (!supabase) return [];

  const { data, error } = await supabase.from('one_view_deliveries')
    .select('id,sender_id')
    .eq('recipient_id', recipientId)
    .is('viewed_at', null)
    .is('opened_at', null)
    .gt('expires_at', new Date().toISOString())
    .order('confirmed_at', { ascending: false })
    .limit(50);

  if (error) throw error;
  return receivedPhotoSchema.array().parse(data);
}
