export interface BroProfile {
  id: string;
  name: string;
  initials: string;
  avatar_color: string;
  pin_code: string;
  email?: string;
  bro_points: number;
  streak: number;
  last_workout_date?: string;
}

export interface ExerciseDefinition {
  id: string;
  name: string;
  defaultSets: number;
  defaultReps: number;
  targetMuscle: string;
}

export interface WorkoutRoutine {
  id: string;
  title: string;
  target_muscle: string;
  created_by?: string;
  exercises: ExerciseDefinition[];
}

export interface WorkoutSession {
  id: string;
  user_id: string;
  routine_id?: string;
  routine_name: string;
  status: 'in_progress' | 'completed';
  current_exercise?: string;
  current_set?: number;
  current_weight_kg?: number;
  bro_points_earned: number;
  started_at: string;
  ended_at?: string;
  /** Resumo local do cardio da sessão (não enviado em workout_sessions). */
  cardio_summary?: CardioSessionSummary;
}

export const CARDIO_MODALITIES = ['treadmill', 'bike', 'stairmaster', 'outdoor_run', 'elliptical'] as const;
export type CardioModality = (typeof CARDIO_MODALITIES)[number];

export interface CardioLogEntry {
  id: string;
  workout_id: string;
  modality: CardioModality;
  duration_minutes: number;
  distance_km?: number;
  calories_burned?: number;
  avg_speed_kmh?: number;
  incline_percentage?: number;
  /** Ritmo no formato m:ss por km. */
  pace_min_km?: string;
  created_at?: string;
}

export interface CardioSessionSummary {
  entries: number;
  total_minutes: number;
  total_distance_km: number;
  total_calories: number;
  modalities: CardioModality[];
}

export const SET_TYPES = ['normal', 'warmup', 'feeder', 'dropset', 'biset'] as const;
export type SetType = (typeof SET_TYPES)[number];

export interface DropsetSubset {
  weight_kg: number;
  reps: number;
}

export interface WorkoutSetLog {
  id: string;
  session_id: string;
  exercise_name: string;
  set_number: number;
  weight_kg: number;
  reps: number;
  is_pr?: boolean;
  /** Ausente em logs antigos: tratar como 'normal'. */
  set_type?: SetType;
  /** Drops subsequentes ao top set (weight_kg/reps) de um Drop-set. */
  dropset_subsets?: DropsetSubset[];
  /** Nome do exercício pareado em um Bi-set. */
  biset_linked_exercise?: string;
  created_at: string;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  iconName: string;
  pointsReward: number;
  unlockedAt?: string;
}
