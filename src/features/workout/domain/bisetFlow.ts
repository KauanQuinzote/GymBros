import { WorkoutSetLog } from '../../../shared/types';

/** Parceiro padrão de um Bi-set: o próximo exercício, ou o anterior se for o último. */
export function resolveDefaultBisetPartner(exerciseCount: number, index: number): number {
  if (exerciseCount < 2) return -1;
  return index < exerciseCount - 1 ? index + 1 : index - 1;
}

const countBisetLogs = (logs: WorkoutSetLog[], exercise: string, partner: string) =>
  logs.filter(
    (l) => l.exercise_name === exercise && l.set_type === 'biset' && l.biset_linked_exercise === partner
  ).length;

/**
 * Indica se a próxima série de `exercise` abre uma rodada do Bi-set (primeira metade,
 * sem descanso depois) ou fecha a rodada iniciada pelo parceiro (descanso depois).
 */
export function getBisetRoundState(
  logs: WorkoutSetLog[],
  exercise: string,
  partner: string
): { isFirstHalf: boolean } {
  const mine = countBisetLogs(logs, exercise, partner);
  const theirs = countBisetLogs(logs, partner, exercise);
  return { isFirstHalf: mine >= theirs };
}
