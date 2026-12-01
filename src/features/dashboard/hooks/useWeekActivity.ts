import { useEffect, useState } from 'react';
import { WorkoutAnalyticsRepository, WeekDayState, currentWeekDays } from '../../workout';

/** Dias da semana atual com treino concluído, para o bloco de sequência da Home. */
export const useWeekActivity = (userId?: string, refreshKey?: unknown, now: Date = new Date()) => {
  const [days, setDays] = useState<{ label: string; state: WeekDayState }[]>(() => currentWeekDays([], now));
  useEffect(() => {
    if (!userId) return;
    let alive = true;
    WorkoutAnalyticsRepository.load(userId)
      .then(({ sessions }) => alive && setDays(currentWeekDays(sessions, now)))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, refreshKey, now.toDateString()]);
  return days;
};
