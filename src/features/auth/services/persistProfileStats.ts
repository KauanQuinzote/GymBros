import { BroProfile } from '../../../shared/types';
import { supabase, isSupabaseConfigured } from '../../../shared/services/supabaseClient';

export type ProfileStats = Partial<Pick<BroProfile, 'bro_points' | 'streak' | 'last_workout_date'>>;

const WARN_PREFIX = 'Falha ao salvar pontos/streak do perfil no Supabase:';

/**
 * Grava pontos/streak do perfil em `profiles` no Supabase.
 * Sem Supabase configurado nao faz nada (modo local usa apenas o AsyncStorage).
 * Falhas sao logadas e nunca propagadas: finalizar o treino nao pode quebrar por erro de rede.
 */
export const persistProfileStats = async (profileId: string, stats: ProfileStats): Promise<void> => {
  if (!isSupabaseConfigured || !supabase) return;
  try {
    const { data, error } = await supabase
      .from('profiles')
      .update(stats)
      .eq('id', profileId)
      .select('id');
    if (error) {
      console.warn(WARN_PREFIX, error);
    } else if (!data || data.length === 0) {
      // PostgREST devolve sucesso mesmo sem linhas afetadas (perfil so existe localmente)
      console.warn('Pontos/streak nao salvos: nenhum perfil com este id no Supabase', profileId);
    }
  } catch (err) {
    console.warn(WARN_PREFIX, err);
  }
};
