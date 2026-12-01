import { WorkoutRoutine, WorkoutSession, WorkoutSetLog } from '../../../shared/types';
import { WorkoutCalculatorService, epleyOneRepMax } from '../services/workoutCalculator';

/**
 * Analytics de evolução (issue #13). Funções puras sobre sessões concluídas e seus logs.
 * Só séries de trabalho contam: aquecimento e feeder ficam fora de volume, 1RM e PRs.
 */

export type AnalyticsPeriod = '1m' | '3m' | '6m' | '1y' | 'all';

export const ANALYTICS_PERIODS: { value: AnalyticsPeriod; label: string }[] = [
  { value: '1m', label: '1M' },
  { value: '3m', label: '3M' },
  { value: '6m', label: '6M' },
  { value: '1y', label: '1A' },
  { value: 'all', label: 'Tudo' },
];

const PERIOD_DAYS: Record<Exclude<AnalyticsPeriod, 'all'>, number> = { '1m': 30, '3m': 91, '6m': 182, '1y': 365 };
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const DAY_MS = 24 * 60 * 60 * 1000;

export interface SessionWithLogs {
  session: WorkoutSession;
  logs: WorkoutSetLog[];
}

export interface ProgressiveOverloadPoint {
  date: string;
  exercise_name: string;
  max_weight_kg: number;
  estimated_1rm: number;
  total_volume_kg: number;
}

export interface PersonalRecord {
  date: string;
  exercise_name: string;
  weight_kg: number;
  reps: number;
  estimated_1rm: number;
  previous_best_1rm: number;
}

export type ProgressionStatus =
  | { kind: 'insufficient'; sessions: number }
  | { kind: 'progressing'; deltaPct: number; best: number }
  | { kind: 'stalled'; weeksSinceBest: number; deltaPct: number; best: number };

export interface FrequencyBucket {
  label: string;
  start: string;
  count: number;
}

const round1 = (v: number) => Math.round(v * 10) / 10;
const isWorking = (log: WorkoutSetLog) => WorkoutCalculatorService.isWorkingSet(log.set_type);
const isCompleted = (d: SessionWithLogs) => d.session.status === 'completed';
const sessionTime = (d: SessionWithLogs) => new Date(d.session.started_at).getTime();
const byDateAsc = (a: SessionWithLogs, b: SessionWithLogs) => sessionTime(a) - sessionTime(b);

export const estimateOneRepMaxEpley = epleyOneRepMax;

export function periodRange(period: AnalyticsPeriod, now: Date): { start: Date | null; previousStart: Date | null } {
  if (period === 'all') return { start: null, previousStart: null };
  const days = PERIOD_DAYS[period];
  const start = new Date(now);
  start.setDate(start.getDate() - days);
  const previousStart = new Date(start);
  previousStart.setDate(previousStart.getDate() - days);
  return { start, previousStart };
}

export function inRange(data: SessionWithLogs[], start: Date | null, end: Date): SessionWithLogs[] {
  return data.filter((d) => {
    const t = sessionTime(d);
    return isCompleted(d) && (!start || t >= start.getTime()) && t <= end.getTime();
  });
}

export function summarizePeriod(data: SessionWithLogs[], start: Date | null, end: Date) {
  const sessions = inRange(data, start, end);
  const tonnageKg = sessions.reduce((sum, d) => sum + WorkoutCalculatorService.totalEffectiveVolume(d.logs), 0);
  return { workouts: sessions.length, tonnageKg: round1(tonnageKg) };
}

/** Um ponto por sessão: melhor 1RM estimado, maior carga e volume do exercício. */
export function buildOverloadSeries(data: SessionWithLogs[], exercise: string): ProgressiveOverloadPoint[] {
  return data
    .filter(isCompleted)
    .sort(byDateAsc)
    .flatMap((d) => {
      const sets = d.logs.filter((l) => l.exercise_name === exercise && isWorking(l));
      if (sets.length === 0) return [];
      return [{
        date: d.session.started_at,
        exercise_name: exercise,
        max_weight_kg: Math.max(...sets.map((s) => s.weight_kg)),
        estimated_1rm: Math.max(...sets.map((s) => WorkoutCalculatorService.estimateOneRepMax(s) ?? 0)),
        total_volume_kg: round1(WorkoutCalculatorService.totalEffectiveVolume(sets)),
      }];
    });
}

/**
 * Progredindo: o melhor 1RM é recente. Estagnado: sem novo melhor há 3+ semanas,
 * com pelo menos 2 sessões depois dele. Menos de 3 sessões: sem dados suficientes.
 */
export function progressionStatus(points: ProgressiveOverloadPoint[], now: Date): ProgressionStatus {
  if (points.length < 3) return { kind: 'insufficient', sessions: points.length };
  let bestIdx = 0;
  points.forEach((p, i) => { if (p.estimated_1rm > points[bestIdx].estimated_1rm) bestIdx = i; });
  const best = points[bestIdx].estimated_1rm;
  const deltaPct = Math.round(((best - points[0].estimated_1rm) / points[0].estimated_1rm) * 100);
  const weeksSinceBest = Math.floor((now.getTime() - new Date(points[bestIdx].date).getTime()) / (7 * DAY_MS));
  const sessionsAfterBest = points.length - 1 - bestIdx;
  if (weeksSinceBest >= 3 && sessionsAfterBest >= 2) return { kind: 'stalled', weeksSinceBest, deltaPct, best };
  return { kind: 'progressing', deltaPct, best };
}

/** PR = série de trabalho cujo 1RM estimado supera todos os anteriores do exercício. Mais recente primeiro. */
export function detectPersonalRecords(data: SessionWithLogs[]): PersonalRecord[] {
  const bestByExercise = new Map<string, number>();
  const records: PersonalRecord[] = [];
  for (const d of data.filter(isCompleted).sort(byDateAsc)) {
    for (const log of d.logs.filter(isWorking)) {
      const e1rm = WorkoutCalculatorService.estimateOneRepMax(log);
      if (e1rm === null) continue;
      const previous = bestByExercise.get(log.exercise_name);
      if (previous !== undefined && e1rm > previous) {
        records.push({
          date: d.session.started_at,
          exercise_name: log.exercise_name,
          weight_kg: log.weight_kg,
          reps: log.reps,
          estimated_1rm: e1rm,
          previous_best_1rm: previous,
        });
      }
      if (previous === undefined || e1rm > previous) bestByExercise.set(log.exercise_name, e1rm);
    }
  }
  return records.reverse();
}

const startOfWeek = (date: Date) => {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); // semana começa na segunda
  return d;
};

/** Frequência por semana (1M/3M) ou por mês (6M/1A/Tudo), terminando no período atual. */
export function frequencyBuckets(data: SessionWithLogs[], period: AnalyticsPeriod, now: Date) {
  const sessions = data.filter(isCompleted);
  if (period === '1m' || period === '3m') {
    const count = period === '1m' ? 5 : 13;
    const current = startOfWeek(now);
    const buckets: FrequencyBucket[] = Array.from({ length: count }, (_, i) => {
      const start = new Date(current);
      start.setDate(start.getDate() - (count - 1 - i) * 7);
      return { label: `${start.getDate()}/${start.getMonth() + 1}`, start: start.toISOString(), count: 0 };
    });
    sessions.forEach((d) => {
      const key = startOfWeek(new Date(d.session.started_at)).toISOString();
      const bucket = buckets.find((b) => b.start === key);
      if (bucket) bucket.count += 1;
    });
    const total = buckets.reduce((s, b) => s + b.count, 0);
    return { unit: 'week' as const, buckets, average: round1(total / count) };
  }
  const first = sessions.length ? new Date(Math.min(...sessions.map(sessionTime))) : now;
  const spanMonths = (now.getFullYear() - first.getFullYear()) * 12 + now.getMonth() - first.getMonth() + 1;
  const count = period === '6m' ? 6 : period === '1y' ? 12 : Math.max(1, Math.min(spanMonths, 24));
  const buckets: FrequencyBucket[] = Array.from({ length: count }, (_, i) => {
    const start = new Date(now.getFullYear(), now.getMonth() - (count - 1 - i), 1);
    return { label: MONTHS[start.getMonth()], start: start.toISOString(), count: 0 };
  });
  sessions.forEach((d) => {
    const t = new Date(d.session.started_at);
    const key = new Date(t.getFullYear(), t.getMonth(), 1).toISOString();
    const bucket = buckets.find((b) => b.start === key);
    if (bucket) bucket.count += 1;
  });
  const total = buckets.reduce((s, b) => s + b.count, 0);
  return { unit: 'month' as const, buckets, average: round1(total / count) };
}

/** Séries de trabalho por grupo muscular nos últimos 7 dias; exercícios fora das fichas vão para "Outros". */
export function weeklyMuscleSets(data: SessionWithLogs[], routines: WorkoutRoutine[], now: Date) {
  const muscleOf = new Map<string, string>();
  routines.forEach((r) => r.exercises.forEach((e) => muscleOf.set(e.name, e.targetMuscle || r.target_muscle)));
  const since = new Date(now.getTime() - 7 * DAY_MS);
  const counts = new Map<string, number>();
  inRange(data, since, now).forEach((d) =>
    d.logs.filter(isWorking).forEach((l) => {
      const muscle = muscleOf.get(l.exercise_name) ?? 'Outros';
      counts.set(muscle, (counts.get(muscle) ?? 0) + 1);
    })
  );
  return Array.from(counts, ([muscle, sets]) => ({ muscle, sets })).sort((a, b) => {
    if (a.muscle === 'Outros') return 1;
    if (b.muscle === 'Outros') return -1;
    return b.sets - a.sets || a.muscle.localeCompare(b.muscle);
  });
}

/** Exercícios ordenados por número de sessões em que apareceram (empate: ordem alfabética). */
export function rankExercises(data: SessionWithLogs[]): string[] {
  const counts = new Map<string, number>();
  data.filter(isCompleted).forEach((d) =>
    new Set(d.logs.filter(isWorking).map((l) => l.exercise_name)).forEach((name) =>
      counts.set(name, (counts.get(name) ?? 0) + 1)
    )
  );
  return Array.from(counts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt-BR')).map(([n]) => n);
}

export type WeekDayState = 'done' | 'today' | 'missed' | 'future';

/** Semana atual (segunda a domingo) para o bloco de sequência: treinou, hoje, perdeu ou ainda vem. */
export function currentWeekDays(data: SessionWithLogs[], now: Date): { label: string; state: WeekDayState }[] {
  const LABELS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
  const monday = startOfWeek(now);
  const trained = new Set(
    data.filter(isCompleted).map((d) => {
      const t = new Date(d.session.started_at);
      return new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime();
    })
  );
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return LABELS.map((label, i) => {
    const day = new Date(monday);
    day.setDate(monday.getDate() + i);
    const t = day.getTime();
    if (trained.has(t)) return { label, state: 'done' as const };
    if (t === today) return { label, state: 'today' as const };
    return { label, state: t < today ? ('missed' as const) : ('future' as const) };
  });
}

const sessionMinutes = (d: SessionWithLogs) =>
  d.session.ended_at
    ? Math.max(0, Math.round((new Date(d.session.ended_at).getTime() - sessionTime(d)) / 60000))
    : 0;

/** Resumo dos últimos 7 dias contra os 7 anteriores: treinos, volume efetivo e minutos treinados. */
export function weekSummary(data: SessionWithLogs[], now: Date) {
  const start = new Date(now.getTime() - 7 * DAY_MS);
  const previousStart = new Date(now.getTime() - 14 * DAY_MS);
  const totals = (from: Date, to: Date) => {
    const sessions = inRange(data, from, to);
    return {
      ...summarizePeriod(data, from, to),
      minutes: sessions.reduce((sum, d) => sum + sessionMinutes(d), 0),
    };
  };
  return { current: totals(start, now), previous: totals(previousStart, new Date(start.getTime() - 1)) };
}
