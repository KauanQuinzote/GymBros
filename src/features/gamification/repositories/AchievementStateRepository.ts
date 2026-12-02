import AsyncStorage from '@react-native-async-storage/async-storage';
import { z } from 'zod';

const AchievementStateSchema = z.object({
  /** id da conquista -> data ISO do desbloqueio. */
  unlocked: z.record(z.string(), z.string()),
  /** Data do cálculo inicial; null enquanto o perfil nunca foi avaliado. */
  initialized_at: z.string().nullable(),
  /** Quantas conquistas o cálculo inicial marcou, para o aviso na aba Conquistas. */
  baseline_count: z.number().int().nonnegative().default(0),
  /** true depois que o aviso do cálculo inicial foi mostrado. */
  baseline_seen: z.boolean().default(true),
});

export type AchievementState = z.infer<typeof AchievementStateSchema>;

const storageKey = (profileId: string) => `@gymbros_achievements_v2_${profileId}`;

export const emptyAchievementState = (): AchievementState => ({
  unlocked: {},
  initialized_at: null,
  baseline_count: 0,
  baseline_seen: true,
});

/** Estado de conquistas por perfil no AsyncStorage. Conteúdo inválido conta como perfil nunca avaliado. */
export const AchievementStateRepository = {
  async get(profileId: string): Promise<AchievementState> {
    try {
      const raw = await AsyncStorage.getItem(storageKey(profileId));
      if (!raw) return emptyAchievementState();
      const parsed = AchievementStateSchema.safeParse(JSON.parse(raw));
      return parsed.success ? parsed.data : emptyAchievementState();
    } catch {
      return emptyAchievementState();
    }
  },

  async save(profileId: string, state: AchievementState): Promise<void> {
    await AsyncStorage.setItem(storageKey(profileId), JSON.stringify(AchievementStateSchema.parse(state)));
  },
};
