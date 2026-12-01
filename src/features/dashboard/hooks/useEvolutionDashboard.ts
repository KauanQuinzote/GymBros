import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../auth';
import {
  AnalyticsDataset,
  AnalyticsPeriod,
  WorkoutAnalyticsRepository,
  buildOverloadSeries,
  detectPersonalRecords,
  frequencyBuckets,
  inRange,
  periodRange,
  progressionStatus,
  rankExercises,
  summarizePeriod,
  weeklyMuscleSets,
} from '../../workout';

/** Estado e cálculos memoizados da tela de Evolução. `now` é injetável para testes. */
export const useEvolutionDashboard = (now: Date = new Date()) => {
  const { activeProfile } = useAuth();
  const [dataset, setDataset] = useState<AnalyticsDataset | null>(null);
  const [period, setPeriod] = useState<AnalyticsPeriod>('3m');
  const [selected, setSelected] = useState<string | null>(null);
  const nowKey = now.toDateString();

  useEffect(() => {
    if (!activeProfile) return;
    let alive = true;
    WorkoutAnalyticsRepository.load(activeProfile.id).then((d) => alive && setDataset(d));
    return () => { alive = false; };
  }, [activeProfile?.id]);

  const view = useMemo(() => {
    const sessions = dataset?.sessions ?? [];
    const { start, previousStart } = periodRange(period, now);
    const current = summarizePeriod(sessions, start, now);
    const previous = start && previousStart ? summarizePeriod(sessions, previousStart, new Date(start.getTime() - 1)) : null;
    const startMs = start?.getTime() ?? 0;
    const records = detectPersonalRecords(sessions).filter((r) => new Date(r.date).getTime() >= startMs);
    const periodSessions = inRange(sessions, start, now);
    const exercises = rankExercises(periodSessions);
    const exercise = selected && exercises.includes(selected) ? selected : exercises[0] ?? null;
    const series = exercise ? buildOverloadSeries(periodSessions, exercise) : [];
    return {
      isEmpty: sessions.length === 0,
      current,
      previous,
      prCount: records.length,
      records: records.slice(0, 5),
      exercises,
      exercise,
      series,
      status: progressionStatus(series, now),
      frequency: frequencyBuckets(sessions, period, now),
      muscleSets: weeklyMuscleSets(sessions, dataset?.routines ?? [], now),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataset, period, selected, nowKey]);

  return { isLoading: dataset === null, period, setPeriod, selectExercise: setSelected, ...view };
};
