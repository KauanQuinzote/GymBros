import { ACHIEVEMENTS } from './catalog';
import { Achievement, AchievementStats, AchievementStatus, UnlockedAchievements } from './types';

/**
 * Specification Pattern: cada conquista é uma especificação "métrica >= alvo" sobre as estatísticas.
 * O motor não conhece a origem dos dados; quem chama monta `AchievementStats` a partir do histórico.
 */
export interface AchievementSpecification {
  isSatisfiedBy: (stats: AchievementStats) => boolean;
}

export const specificationFor = (achievement: Achievement): AchievementSpecification => ({
  isSatisfiedBy: (stats) => stats[achievement.metric] >= achievement.required_progress,
});

export const meetsAchievement = (achievement: Achievement, stats: AchievementStats): boolean =>
  specificationFor(achievement).isSatisfiedBy(stats);

/** Status de cada conquista: progresso atual e desbloqueio (salvo ou atingido agora). */
export function evaluateAchievements(
  stats: AchievementStats,
  unlocked: UnlockedAchievements,
  catalog: Achievement[] = ACHIEVEMENTS
): AchievementStatus[] {
  return catalog.map((achievement) => {
    const value = stats[achievement.metric];
    const unlockedAt = unlocked[achievement.id];
    const isUnlocked = Boolean(unlockedAt) || meetsAchievement(achievement, stats);
    const progress = Math.min(value, achievement.required_progress);
    return {
      achievement,
      value,
      progress: isUnlocked ? achievement.required_progress : progress,
      ratio: isUnlocked ? 1 : progress / achievement.required_progress,
      unlocked: isUnlocked,
      ...(unlockedAt ? { unlocked_at: unlockedAt } : {}),
    };
  });
}

/** Conquistas atingidas pelas estatísticas que ainda não foram salvas como desbloqueadas. */
export function findNewUnlocks(
  stats: AchievementStats,
  unlocked: UnlockedAchievements,
  catalog: Achievement[] = ACHIEVEMENTS
): Achievement[] {
  return catalog.filter((a) => !unlocked[a.id] && meetsAchievement(a, stats));
}
