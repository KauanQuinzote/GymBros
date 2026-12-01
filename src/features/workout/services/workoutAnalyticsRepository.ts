import { LocalStorageService } from '../../../shared/services/storage';
import { WorkoutRoutine } from '../../../shared/types';
import { SessionWithLogs } from '../domain/analytics';

export interface AnalyticsDataset {
  sessions: SessionWithLogs[];
  routines: WorkoutRoutine[];
}

let cache: { key: string; value: AnalyticsDataset } | null = null;

/**
 * Repository Pattern: reúne sessões concluídas do usuário, seus logs e as fichas
 * (para mapear exercício -> grupo muscular). Memoiza enquanto as sessões não mudam.
 */
export const WorkoutAnalyticsRepository = {
  async load(userId: string): Promise<AnalyticsDataset> {
    const all = await LocalStorageService.getSessions();
    const mine = all.filter((s) => s.user_id === userId && s.status === 'completed');
    const key = `${userId}:${mine.map((s) => `${s.id}@${s.ended_at ?? ''}`).join('|')}`;
    if (cache?.key === key) return cache.value;

    const [sessions, routines] = await Promise.all([
      Promise.all(mine.map(async (session) => ({ session, logs: await LocalStorageService.getSetLogs(session.id) }))),
      LocalStorageService.getRoutines(),
    ]);
    const value = { sessions, routines };
    cache = { key, value };
    return value;
  },

  /** Apenas para testes. */
  clearCache() {
    cache = null;
  },
};
