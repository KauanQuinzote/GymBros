import { z } from 'zod';
import { SET_TYPES, SetType } from '../../../shared/types';

export const SetTypeSchema = z.enum(SET_TYPES);

export const DropsetSubsetSchema = z.object({
  weight_kg: z.number().nonnegative(),
  reps: z.number().int().positive(),
});

/**
 * Contrato de uma série registrada (issue #9). Adaptado ao modelo atual do app,
 * que identifica exercícios pelo nome (`exercise_name`) em vez de `exercise_id`.
 */
export const WorkoutSetSchema = z.object({
  id: z.string().min(1),
  exercise_name: z.string().min(1),
  set_number: z.number().int().positive(),
  set_type: SetTypeSchema.default('normal'),
  weight_kg: z.number().nonnegative(),
  reps: z.number().int().positive(),
  rpe: z.number().min(1).max(10).optional(),
  completed: z.boolean().default(false),
  dropset_subsets: z.array(DropsetSubsetSchema).optional(),
  biset_linked_exercise: z.string().min(1).optional(),
});

export type WorkoutSet = z.infer<typeof WorkoutSetSchema>;

/** Opções extras aceitas por `logSet` para séries avançadas. */
export const AdvancedSetOptionsSchema = z
  .object({
    setType: SetTypeSchema.optional(),
    dropsetSubsets: z.array(DropsetSubsetSchema).optional(),
    bisetLinkedExercise: z.string().min(1).optional(),
    skipRestTimer: z.boolean().optional(),
  })
  .refine((o) => o.setType !== 'dropset' || (o.dropsetSubsets?.length ?? 0) > 0, {
    message: 'Drop-set precisa de pelo menos um drop.',
    path: ['dropsetSubsets'],
  })
  .refine((o) => o.setType !== 'biset' || Boolean(o.bisetLinkedExercise), {
    message: 'Bi-set precisa do exercício pareado.',
    path: ['bisetLinkedExercise'],
  });

export type AdvancedSetOptions = z.infer<typeof AdvancedSetOptionsSchema>;

export interface SetTypeMeta {
  label: string;
  /** Letra exibida no pill badge; null para série normal (sem badge). */
  badge: string | null;
  description: string;
}

export const SET_TYPE_META: Record<SetType, SetTypeMeta> = {
  normal: { label: 'Normal', badge: null, description: 'Série de trabalho padrão.' },
  warmup: { label: 'Aquecimento', badge: 'W', description: 'Não conta no volume nem em PRs.' },
  feeder: { label: 'Feeder', badge: 'F', description: 'Aproximação de carga. Não conta no volume.' },
  dropset: { label: 'Drop-set', badge: 'D', description: 'Reduz a carga sem descanso entre drops.' },
  biset: { label: 'Bi-set', badge: 'B', description: 'Alterna com outro exercício sem descanso.' },
};

const PLATE_STEP_KG = 2.5;

/** Sugere a carga do próximo drop (~80%), arredondada para baixo em anilhas de 2,5 kg. */
export function suggestNextDropWeight(previousKg: number): number {
  if (!Number.isFinite(previousKg) || previousKg <= 0) return 0;
  return Math.floor((previousKg * 0.8) / PLATE_STEP_KG) * PLATE_STEP_KG;
}
