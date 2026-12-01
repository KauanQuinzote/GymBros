import AsyncStorage from '@react-native-async-storage/async-storage';
import { BroProfile } from '../../../shared/types';

/**
 * Campos de pontos/streak que nao chegaram ao Supabase (issue #42).
 *
 * Guarda so QUAIS campos estao pendentes, nao os valores: o valor mais recente de cada campo
 * ja esta no perfil salvo no AsyncStorage. Assim, se uma gravacao antiga falhar depois de uma
 * mais nova ter dado certo, o reenvio usa o valor local atual e nunca um valor antigo.
 */
export type PendingStatField = keyof Pick<BroProfile, 'bro_points' | 'streak' | 'last_workout_date'>;

export type PendingStatsMap = Record<string, PendingStatField[]>;

export const PENDING_PROFILE_STATS_KEY = '@gymbros_pending_profile_stats';

const read = async (): Promise<PendingStatsMap> => {
  try {
    const raw = await AsyncStorage.getItem(PENDING_PROFILE_STATS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
};

// Ler-alterar-gravar em fila: gravacoes disparadas juntas (finishWorkout: pontos + streak)
// nao podem sobrescrever a marcacao uma da outra.
let queue: Promise<unknown> = Promise.resolve();

const update = (change: (map: PendingStatsMap) => void): Promise<void> => {
  const run = queue.then(async () => {
    try {
      const map = await read();
      change(map);
      await AsyncStorage.setItem(PENDING_PROFILE_STATS_KEY, JSON.stringify(map));
    } catch (err) {
      console.warn('Falha ao atualizar pendencias de pontos/streak:', err);
    }
  });
  queue = run;
  return run;
};

export const getPendingStats = async (): Promise<PendingStatsMap> => {
  await queue;
  return read();
};

export const markPendingStats = (profileId: string, fields: PendingStatField[]): Promise<void> =>
  update((map) => {
    map[profileId] = Array.from(new Set([...(map[profileId] ?? []), ...fields]));
  });

export const clearPendingStats = (profileId: string, fields: PendingStatField[]): Promise<void> =>
  update((map) => {
    const remaining = (map[profileId] ?? []).filter((f) => !fields.includes(f));
    if (remaining.length > 0) map[profileId] = remaining;
    else delete map[profileId];
  });
