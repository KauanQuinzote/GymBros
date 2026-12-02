import { z } from 'zod';

export const AchievementCategorySchema = z.enum(['strength', 'consistency', 'social', 'cardio', 'challenges']);
export type AchievementCategory = z.infer<typeof AchievementCategorySchema>;

export const ACHIEVEMENT_METRICS = [
  'max_weight_kg',
  'working_sets',
  'personal_records',
  'best_session_volume_kg',
  'workouts_completed',
  'best_streak_days',
  'perfect_weeks',
  'best_leg_week_streak',
  'cardio_workouts',
  'cardio_km',
  'cardio_minutes',
  'dropsets',
  'bisets',
  'weekend_workouts',
  'early_workouts',
  'late_workouts',
  'max_prs_in_session',
  'max_bench_kg',
  'distinct_bros_nudged',
  'nudge_days',
] as const;

export const AchievementMetricSchema = z.enum(ACHIEVEMENT_METRICS);
export type AchievementMetric = z.infer<typeof AchievementMetricSchema>;

/** Contrato da issue #18, com a métrica avaliada e a trilha/nível a que a conquista pertence. */
export const AchievementSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().min(1),
  category: AchievementCategorySchema,
  points_reward: z.number().int().positive(),
  icon_name: z.string().min(1),
  is_secret: z.boolean().default(false),
  required_progress: z.number().positive(),
  metric: AchievementMetricSchema,
  track_id: z.string().min(1),
  tier: z.number().int().positive(),
});

export type Achievement = z.infer<typeof AchievementSchema>;

export type AchievementStats = Record<AchievementMetric, number>;

/** Mapa id -> data ISO do desbloqueio. */
export type UnlockedAchievements = Record<string, string>;

export interface AchievementStatus {
  achievement: Achievement;
  /** Valor atual da métrica. */
  value: number;
  /** Valor limitado ao alvo, para barras de progresso. */
  progress: number;
  /** 0 a 1. */
  ratio: number;
  unlocked: boolean;
  unlocked_at?: string;
}
