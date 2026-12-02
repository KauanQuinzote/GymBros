import { WorkoutRoutine, WorkoutSetLog } from '../../../shared/types';
import { WorkoutCalculatorService, epleyOneRepMax } from '../services/workoutCalculator';
import { SessionWithLogs } from './analytics';

/**
 * Comparação da Evolução com o grupo e com o app (ADR 007). Funções puras.
 * As definições espelham a RPC `get_comparison_stats`; mudou aqui, muda lá
 * (documentation/evolution-comparison-spec.md).
 */

export const COMPARISON_WINDOW_DAYS = 28;
const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_PLAUSIBLE_KG = 500;
const LEG_MUSCLE = /perna|quadr|posterior|gl[uú]t|panturr|coxa/i;

export const COMPARISON_METRICS = [
  'workouts_per_week',
  'avg_duration_min',
  'sets_per_workout',
  'leg_progress_pct',
  'current_streak_days',
  'best_streak_days',
  'cardio_minutes',
] as const;
export type ComparisonMetric = (typeof COMPARISON_METRICS)[number];
export type ComparisonValues = Partial<Record<ComparisonMetric, number | null>>;

export interface MetricDistribution {
  n: number;
  /** Decis 10% a 90% (9 valores, crescentes). */
  deciles: number[];
}

export interface ComparisonReference {
  /** Pessoas ativas na referência. */
  n: number;
  metrics: Partial<Record<ComparisonMetric, MetricDistribution | null>>;
}

const round1 = (v: number) => Math.round(v * 10) / 10;
const avg = (values: number[]) => (values.length ? values.reduce((s, v) => s + v, 0) / values.length : null);
const median = (values: number[]) => {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};
const isWorking = (l: WorkoutSetLog) => WorkoutCalculatorService.isWorkingSet(l.set_type) && l.weight_kg <= MAX_PLAUSIBLE_KG;
const startOf = (d: SessionWithLogs) => new Date(d.session.started_at).getTime();
const localDay = (iso: string) => {
  const d = new Date(iso);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};

/** Sequências de dias seguidos com treino: a maior e a que termina no último dia treinado. */
const streaks = (sessions: SessionWithLogs[]) => {
  const days = [...new Set(sessions.map((d) => localDay(d.session.started_at)))].sort((a, b) => a - b);
  let best = 0;
  let run = 0;
  days.forEach((day, i) => {
    run = i > 0 && Math.round((day - days[i - 1]) / DAY_MS) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return { best, last: run, lastDay: days[days.length - 1] ?? null };
};

const bestOneRepMaxByLegExercise = (sessions: SessionWithLogs[], muscles: Map<string, string>) => {
  const best = new Map<string, number>();
  sessions.forEach((d) =>
    d.logs.filter(isWorking).forEach((l) => {
      if (!LEG_MUSCLE.test(muscles.get(l.exercise_name) ?? '') || l.reps <= 0) return;
      best.set(l.exercise_name, Math.max(best.get(l.exercise_name) ?? 0, epleyOneRepMax(l.weight_kg, l.reps)));
    })
  );
  return best;
};

/** As 7 métricas do usuário; `null` onde ele não entra na referência (ver spec). */
export function computeComparisonMetrics(sessions: SessionWithLogs[], routines: WorkoutRoutine[], now: Date): Record<ComparisonMetric, number | null> {
  const done = sessions.filter((d) => d.session.status === 'completed');
  const end = now.getTime();
  const start = end - COMPARISON_WINDOW_DAYS * DAY_MS;
  const prevStart = start - COMPARISON_WINDOW_DAYS * DAY_MS;
  const win = done.filter((d) => startOf(d) >= start && startOf(d) <= end);
  const prev = done.filter((d) => startOf(d) >= prevStart && startOf(d) < start);

  const durations = win
    .map((d) => (d.session.ended_at ? (new Date(d.session.ended_at).getTime() - startOf(d)) / 60000 : NaN))
    .filter((m) => m >= 5 && m <= 240);
  const setCounts = win.map((d) => d.logs.filter(isWorking).length).filter((c) => c > 0);

  const muscles = new Map<string, string>();
  routines.forEach((r) => r.exercises.forEach((e) => muscles.set(e.name, e.targetMuscle || r.target_muscle)));
  const before = bestOneRepMaxByLegExercise(prev, muscles);
  const after = bestOneRepMaxByLegExercise(win, muscles);
  const legDeltas = [...after].filter(([name]) => (before.get(name) ?? 0) > 0).map(([name, v]) => ((v - before.get(name)!) / before.get(name)!) * 100);
  const legMedian = median(legDeltas);

  // Sequência atual: continua viva se o último treino foi hoje ou ontem (mesma regra do perfil).
  const s = streaks(done);
  const today = localDay(now.toISOString());
  const current = s.lastDay === null ? null : Math.round((today - s.lastDay) / DAY_MS) <= 1 ? s.last : 0;

  const cardio = win.reduce((sum, d) => sum + (d.session.cardio_summary?.total_minutes ?? 0), 0);
  const avgDuration = avg(durations);
  const avgSets = avg(setCounts);

  return {
    workouts_per_week: win.length ? win.length / 4 : null,
    avg_duration_min: avgDuration === null ? null : Math.round(avgDuration),
    sets_per_workout: avgSets === null ? null : round1(avgSets),
    leg_progress_pct: legMedian === null ? null : round1(legMedian),
    current_streak_days: current,
    best_streak_days: done.length ? s.best : null,
    cardio_minutes: win.length && cardio > 0 ? Math.round(cardio) : null,
  };
}

/** Percentil (5 a 95) de `value` interpolado entre os decis 10%..90%. */
export function percentileFromDeciles(value: number, deciles: number[]): number {
  if (value < deciles[0]) return 5;
  if (value > deciles[deciles.length - 1]) return 95;
  const equal = deciles.map((q, i) => (q === value ? (i + 1) * 10 : null)).filter((p): p is number => p !== null);
  if (equal.length) return Math.round((equal[0] + equal[equal.length - 1]) / 2);
  const i = deciles.findIndex((q) => q > value);
  const lo = deciles[i - 1];
  const hi = deciles[i];
  return Math.round(i * 10 + ((value - lo) / (hi - lo)) * 10);
}

export interface ReferenceSummary {
  median: string | null;
  percentile: number | null;
  /** Frase pronta, ou `null` quando o usuário não tem valor para comparar. */
  text: string | null;
}

export interface ComparisonRow {
  key: ComparisonMetric;
  title: string;
  mine: string;
  /** Motivo de não haver valor seu, quando `mine` é "—". */
  empty: string | null;
  app: ReferenceSummary | null;
  group: ReferenceSummary | null;
  /** Faixa típica (10% a 90%) do app, para o gráfico. */
  range: { low: number; high: number; mine: number | null; groupMedian: number | null; appMedian: number } | null;
}

const num = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 });

const METRIC_COPY: Record<ComparisonMetric, { title: string; format: (v: number) => string; high: string; low: string; empty: string }> = {
  workouts_per_week: { title: 'Treinos por semana', format: num, high: 'que mais treinam', low: 'que menos treinam', empty: 'Sem treinos nas últimas 4 semanas' },
  avg_duration_min: { title: 'Duração média do treino', format: (v) => `${num(v)} min`, high: 'com treinos mais longos', low: 'com treinos mais curtos', empty: 'Sem treinos com duração registrada' },
  sets_per_workout: { title: 'Séries por treino', format: num, high: 'com mais séries por treino', low: 'com menos séries por treino', empty: 'Sem séries registradas nas últimas 4 semanas' },
  leg_progress_pct: { title: 'Evolução em pernas', format: (v) => `${v > 0 ? '+' : ''}${num(v)}%`, high: 'que mais evoluíram em pernas', low: 'que menos evoluíram em pernas', empty: 'Treine pernas nas últimas 8 semanas para comparar' },
  current_streak_days: { title: 'Sequência atual', format: (v) => `${num(v)} ${v === 1 ? 'dia' : 'dias'}`, high: 'com as maiores sequências agora', low: 'com as menores sequências agora', empty: 'Sem treinos concluídos' },
  best_streak_days: { title: 'Maior sequência', format: (v) => `${num(v)} ${v === 1 ? 'dia' : 'dias'}`, high: 'com as maiores sequências', low: 'com as menores sequências', empty: 'Sem treinos concluídos' },
  cardio_minutes: { title: 'Tempo de cardio', format: (v) => `${num(v)} min`, high: 'que mais fazem cardio', low: 'que menos fazem cardio', empty: 'Sem cardio nas últimas 4 semanas' },
};

const summarize = (metric: ComparisonMetric, mine: number | null, ref: ComparisonReference | null, scope: 'app' | 'grupo'): ReferenceSummary | null => {
  if (!ref) return null;
  const dist = ref.metrics[metric];
  if (!dist) return { median: null, percentile: null, text: 'Poucos bros ativos para comparar' };
  const copy = METRIC_COPY[metric];
  const median = copy.format(round1(dist.deciles[4]));
  if (mine === null) return { median, percentile: null, text: null };
  const percentile = percentileFromDeciles(mine, dist.deciles);
  const where = scope === 'app' ? 'no app' : 'no grupo';
  const text =
    percentile >= 95 ? `Entre os 10% ${copy.high} ${where}`
    : percentile <= 5 ? `Entre os 10% ${copy.low} ${where}`
    : `Mais que ${percentile}% do ${scope}`;
  return { median, percentile, text };
};

/** Linhas prontas para a tela, na ordem da spec. Métrica ausente em `mine` conta como sem valor. */
export function buildComparisonRows(mine: ComparisonValues, app: ComparisonReference | null, group: ComparisonReference | null): ComparisonRow[] {
  return COMPARISON_METRICS.filter((m) => m in mine).map((key) => {
    const value = mine[key] ?? null;
    const appDist = app?.metrics[key] ?? null;
    const groupDist = group?.metrics[key] ?? null;
    return {
      key,
      title: METRIC_COPY[key].title,
      mine: value === null ? '—' : METRIC_COPY[key].format(value),
      empty: value === null ? METRIC_COPY[key].empty : null,
      app: summarize(key, value, app, 'app'),
      group: summarize(key, value, group, 'grupo'),
      range: appDist
        ? { low: appDist.deciles[0], high: appDist.deciles[8], mine: value, groupMedian: groupDist?.deciles[4] ?? null, appMedian: appDist.deciles[4] }
        : null,
    };
  });
}
