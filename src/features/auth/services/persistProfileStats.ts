import { BroProfile } from '../../../shared/types';
import { supabase, isSupabaseConfigured } from '../../../shared/services/supabaseClient';

export type ProfileStats = Partial<Pick<BroProfile, 'bro_points' | 'streak' | 'last_workout_date'>>;

const WARN_PREFIX = 'Falha ao salvar pontos/streak do perfil no Supabase:';

/**
 * Grava pontos/streak do perfil em `profiles` no Supabase.
 * Sem Supabase configurado nao faz nada (modo local usa apenas o AsyncStorage).
 * Falhas sao logadas e nunca propagadas: finalizar o treino nao pode quebrar por erro de rede.
 *
 * @returns `false` quando vale tentar de novo depois (erro do Supabase ou sem rede, issue #42);
 *          `true` quando gravou ou quando nao ha o que reenviar (sem Supabase, perfil inexistente no servidor).
 */
export const persistProfileStats = async (profileId: string, stats: ProfileStats): Promise<boolean> => {
  if (!isSupabaseConfigured || !supabase) return true;
  try {
    const { data, error } = await supabase
      .from('profiles')
      .update(stats)
      .eq('id', profileId)
      .select('id');
    if (error) {
      console.warn(WARN_PREFIX, error);
      return false;
    }
    if (!data || data.length === 0) {
      // PostgREST devolve sucesso mesmo sem linhas afetadas (perfil so existe localmente):
      // reenviar nao adianta
      console.warn('Pontos/streak nao salvos: nenhum perfil com este id no Supabase', profileId);
    }
    return true;
  } catch (err) {
    console.warn(WARN_PREFIX, err);
    return false;
  }
};
