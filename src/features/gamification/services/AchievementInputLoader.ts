import AsyncStorage from '@react-native-async-storage/async-storage';
// Import direto (não pelo index do treino) para não criar ciclo com o WorkoutContext.
import { WorkoutAnalyticsRepository } from '../../workout/services/workoutAnalyticsRepository';
import { AchievementNudge, AchievementStatsInput } from '../domain/achievements';

/** Mesma chave do ChillingContext: histórico local de provocações do aparelho. */
export const NUDGE_HISTORY_KEY = '@gymbros_nudges_history';

const loadSentNudges = async (profileId: string): Promise<AchievementNudge[]> => {
  try {
    const raw = await AsyncStorage.getItem(NUDGE_HISTORY_KEY);
    const list: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(list)) return [];
    return list
      .filter((n) => n && n.sender_id === profileId && typeof n.created_at === 'string')
      .map((n) => ({ receiver_id: String(n.receiver_id ?? ''), created_at: n.created_at }));
  } catch {
    return [];
  }
};

/** Junta o histórico local do perfil que alimenta as estatísticas de conquistas. */
export const AchievementInputLoader = {
  async load(profileId: string): Promise<AchievementStatsInput> {
    const [dataset, nudges] = await Promise.all([
      WorkoutAnalyticsRepository.load(profileId),
      loadSentNudges(profileId),
    ]);
    return { sessions: dataset.sessions, routines: dataset.routines, nudges };
  },
};
