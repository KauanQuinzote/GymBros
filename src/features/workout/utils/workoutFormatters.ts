import { ExerciseDefinition, WorkoutRoutine, WorkoutSession, WorkoutSetLog } from '../../../shared/types';
import { WorkoutCalculatorService } from '../services/workoutCalculator';

/**
 * Generates an RFC 4122 v4 UUID using crypto.randomUUID when available, with Math.random fallback.
 */
export function generateUuid(): string {
  const nativeRandomUuid = globalThis.crypto?.randomUUID;
  if (typeof nativeRandomUuid === 'function') {
    return nativeRandomUuid.call(globalThis.crypto);
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const r = Math.floor(Math.random() * 16);
    const v = char === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Strips local-only fields (routine_id, cardio_summary) before persisting a WorkoutSession to Supabase.
 * Cardio entries are persisted on their own table (cardio_logs).
 */
export function toSupabaseSessionPayload(
  session: WorkoutSession
): Omit<WorkoutSession, 'routine_id' | 'cardio_summary'> {
  const { routine_id: _routineId, cardio_summary: _cardioSummary, ...payload } = session;
  return payload;
}

/**
 * Returns the number of exercises and total planned sets for a workout routine.
 */
export function getRoutineSummary(routine: WorkoutRoutine): {
  exerciseCount: number;
  totalSets: number;
} {
  const exercises = routine.exercises ?? [];
  const totalSets = exercises.reduce((sum, ex) => sum + (ex.defaultSets || 0), 0);
  return {
    exerciseCount: exercises.length,
    totalSets,
  };
}

/**
 * Formats elapsed time between startedAtIso and nowMs (default Date.now()) as MM:SS or HH:MM:SS.
 */
export function formatDuration(startedAtIso: string, nowMs?: number): string {
  const startMs = Date.parse(startedAtIso);
  if (Number.isNaN(startMs)) return '00:00';

  const currentMs = nowMs ?? Date.now();
  const totalSeconds = Math.max(0, Math.floor((currentMs - startMs) / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (val: number) => String(val).padStart(2, '0');
  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

/** Lê um número digitado aceitando vírgula ou ponto decimal ("82,5" e "82.5"). NaN se inválido. */
export function parseDecimalInput(value: string): number {
  const normalized = value.trim().replace(',', '.');
  return normalized === '' ? NaN : parseFloat(normalized);
}

/** Valor para um campo de carga: vírgula decimal, até 2 casas, sem ",0" (82,5 · 100 · 101,25). */
export function formatDecimalInput(value: number): string {
  return String(Math.round(value * 100) / 100).replace('.', ',');
}

/**
 * Tamanho da fonte do campo numérico entre os botões − e +: diminui com o número de caracteres
 * para "102,5" ou "101,25" caberem sem cortar no espaço de um celular.
 */
export function stepperFontSize(value: string): number {
  const length = value.length;
  // Medido com Barlow Semi Condensed: cabe em ~40px (campo de carga num celular de 360px).
  if (length <= 3) return 28;
  if (length === 4) return 22;
  if (length === 5) return 18;
  return 15;
}

/**
 * Steps a weight input string by delta (kg), clamping to >= 0 and omitting trailing ,0.
 */
export function stepWeightKg(current: string, delta: number): string {
  const parsed = parseDecimalInput(current);
  const base = Number.isNaN(parsed) ? 0 : parsed;
  return formatDecimalInput(Math.max(0, base + delta));
}

/**
 * Steps a repetitions input string by integer delta, clamping to >= 1.
 */
export function stepReps(current: string, delta: number): string {
  const parsed = parseInt(current, 10);
  const base = Number.isNaN(parsed) ? 0 : parsed;
  const next = Math.max(1, base + delta);
  return String(next);
}

/**
 * Computes set completion metrics for an exercise within the current session logs.
 * Warm-up and feeder sets are not working sets and do not count towards the target.
 */
export function computeExerciseProgress(
  logs: WorkoutSetLog[],
  exerciseName: string,
  targetSets: number
): { completed: number; target: number; ratio: number; isDone: boolean } {
  const completed = logs.filter(
    (log) => log.exercise_name === exerciseName && WorkoutCalculatorService.isWorkingSet(log.set_type)
  ).length;
  const target = Math.max(targetSets, 1);
  const ratio = Math.min(1, completed / target);
  const isDone = completed >= target;
  return { completed, target, ratio, isDone };
}

/**
 * Builds an ephemeral free-form WorkoutRoutine without requiring a saved template.
 */
export function createFreeWorkoutRoutine(profileId?: string): WorkoutRoutine {
  return {
    id: `free_${Date.now()}`,
    title: 'Treino Livre',
    target_muscle: 'Geral',
    created_by: profileId,
    exercises: [
      {
        id: 'free-ex-1',
        name: 'Treino Livre',
        defaultSets: 4,
        defaultReps: 10,
        targetMuscle: 'Geral',
      },
    ],
  };
}

/**
 * Resolves the exercises of the active session from its routine (by id, then title),
 * falling back to a single placeholder exercise when the routine is unknown or empty.
 */
export function resolveSessionExercises(
  session: WorkoutSession | null,
  routines: WorkoutRoutine[]
): ExerciseDefinition[] {
  const routine = session
    ? routines.find((r) => r.id === session.routine_id) ||
      routines.find((r) => r.title === session.routine_name)
    : undefined;
  if (routine?.exercises?.length) return routine.exercises;
  return [
    {
      id: 'ex-def-1',
      name: session?.current_exercise || 'Exercício Inicial',
      defaultSets: 4,
      defaultReps: 10,
      targetMuscle: 'Geral',
    },
  ];
}
