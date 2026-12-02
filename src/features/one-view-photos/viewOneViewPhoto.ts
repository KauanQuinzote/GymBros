import { z } from 'zod';
import { supabase } from '../../shared/services/supabaseClient';

const sessionSchema = z.object({ url: z.string().url(), remainingMs: z.number().int().positive().max(10000) });

export async function openOneViewPhoto(deliveryId: string) {
  const startedAt = Date.now();
  if (!supabase) throw new Error('Supabase indisponível');
  const { data, error } = await supabase.functions.invoke('one-view-photo', {
    body: { action: 'open', deliveryId },
  });
  if (error) throw error;
  const { url, remainingMs } = sessionSchema.parse(data);
  return { url, deadline: startedAt + remainingMs };
}

export async function consumeOneViewPhoto(deliveryId: string) {
  if (!supabase) return;
  const { error } = await supabase.functions.invoke('one-view-photo', {
    body: { action: 'close', deliveryId },
  });
  if (error) throw error;
}
