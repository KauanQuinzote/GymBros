import { WeekDayState } from '../../workout';
import { StreakStatus } from '../../auth/domain/streakStatus';

type WeekDay = { label: string; state: WeekDayState };

/**
 * Marca como treinados os dias da semana cobertos pela sequência. O histórico fica só no aparelho
 * e a sequência vem do servidor: em outro aparelho o card mostraria "5 dias" com a semana vazia.
 */
export const markStreakDays = (days: WeekDay[], status: StreakStatus, today: string): WeekDay[] => {
  const [y, m, d] = today.split('-').map(Number);
  const todayIndex = (new Date(y, m - 1, d).getDay() + 6) % 7; // semana começa na segunda
  const last = status.trainedToday ? todayIndex : todayIndex - 1;
  return days.map((day, i) => (i <= last && i > last - status.days ? { ...day, state: 'done' as const } : day));
};
