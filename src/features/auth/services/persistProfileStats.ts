import { BroProfile } from '../../../shared/types';
import { supabase, isSupabaseConfigured } from '../../../shared/services/supabaseClient';

export type ProfileStats = Partial<Pick<BroProfile, 'bro_points' | 'streak' | 'last_workout_date'>>;

/**
 * Grava pontos/streak do perfil em `profiles` no Supabase.
 * Sem Supabase configurado nao faz nada (modo local usa apenas o AsyncStorage).
 * Falhas sao logadas e nunca propagadas: finalizar o treino nao pode quebrar por erro de rede.
 */
export const persistProfileStats = async (profileId: string, stats: ProfileStats): Promise<void> => {
  if (!isSupabaseConfigured || !supabase) return;
  try {
    const { error } = await supabase.from('profiles').update(stats).eq('id', profileId);
    if (error) console.warn('Falha ao salvar pontos/streak do perfil no Supabase:', error);
  } catch (err) {
    console.warn('Falha ao salvar pontos/streak do perfil no Supabase:', err);
  }
};
