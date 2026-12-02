import { daysBetween } from './computeNextStreak';

export interface StreakStatus {
  /** Dias seguidos que ainda valem hoje (0 quando a sequência já quebrou). */
  days: number;
  trainedToday: boolean;
}

/**
 * Sequência válida em `today`. O valor salvo só muda ao finalizar um treino, então sozinho ele
 * continuaria aparecendo depois de dias parados: vale se o último treino foi hoje ou ontem.
 * Data futura (fuso, viagem, dado antigo em UTC) conta como hoje, como em `computeNextStreak`.
 */
export const streakStatus = (
  streak: number,
  lastWorkoutDate: string | null | undefined,
  today: string
): StreakStatus => {
  const gap = lastWorkoutDate ? daysBetween(lastWorkoutDate, today) : NaN;
  if (Number.isNaN(gap) || gap > 1) return { days: 0, trainedToday: false };
  return { days: streak, trainedToday: gap <= 0 };
};
