import { WorkoutRoutine, WorkoutSetLog } from '../../../../shared/types';
import { toLocalDateString } from '../../../../shared/utils/localDate';
// Módulos puros do treino importados direto (não pelo index da feature) para não criar ciclo:
// o WorkoutContext, exportado pelo index, depende do serviço de conquistas.
import { SessionWithLogs, detectPersonalRecords } from '../../../workout/domain/analytics';
import { WorkoutCalculatorService } from '../../../workout/services/workoutCalculator';
import { ACHIEVEMENT_METRICS, AchievementStats } from './types';

export interface AchievementNudge {
  receiver_id: string;
  created_at: string;
}

export interface AchievementStatsInput {
  sessions: SessionWithLogs[];
  routines: WorkoutRoutine[];
  /** Provocações enviadas pelo perfil. */
  nudges: AchievementNudge[];
}

const MAX_PLAUSIBLE_KG = 500;
const DAY_MS = 24 * 60 * 60 * 1000;
const LEG_MUSCLE = /perna|quadr|posterior|gl[uú]t|panturr|coxa/i;
const BENCH = /supino/i;

export const emptyAchievementStats = (): AchievementStats =>
  Object.fromEntries(ACHIEVEMENT_METRICS.map((m) => [m, 0])) as AchievementStats;

const isWorking = (log: WorkoutSetLog) =>
  WorkoutCalculatorService.isWorkingSet(log.set_type) && log.weight_kg <= MAX_PLAUSIBLE_KG;

const maxOf = (values: number[]) => values.reduce((max, v) => Math.max(max, v), 0);
const round1 = (v: number) => Math.round(v * 10) / 10;

/** Dia local à meia-noite, em ms. */
const localDay = (iso: string) => {
  const d = new Date(iso);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};

/** Segunda-feira (local) da semana da data, em ms. */
const weekStart = (iso: string) => {
  const d = new Date(localDay(iso));
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
};

/** Maior sequência de valores consecutivos (passo em dias) numa lista de instantes locais. */
const longestRun = (instants: number[], stepDays: number) => {
  const sorted = [...new Set(instants)].sort((a, b) => a - b);
  let best = 0;
  let run = 0;
  sorted.forEach((value, i) => {
    const gap = i === 0 ? null : Math.round((value - sorted[i - 1]) / DAY_MS);
    run = gap === stepDays ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
};

const muscleIndex = (routines: WorkoutRoutine[]) => {
  const map = new Map<string, string>();
  routines.forEach((r) => r.exercises.forEach((e) => map.set(e.name, e.targetMuscle || r.target_muscle)));
  return map;
};

/** Estatísticas que alimentam as conquistas. Função pura: só sessões concluídas e séries de trabalho contam. */
export function computeAchievementStats({ sessions, routines, nudges }: AchievementStatsInput): AchievementStats {
  const done = sessions.filter((d) => d.session.status === 'completed');
  const working = done.map((d) => ({ ...d, logs: d.logs.filter(isWorking) }));
  const allLogs = working.flatMap((d) => d.logs);
  const records = detectPersonalRecords(working);
  const muscles = muscleIndex(routines);
  const hourOf = (d: SessionWithLogs) => new Date(d.session.started_at).getHours();

  const workoutsPerWeek = new Map<number, number>();
  done.forEach((d) => {
    const week = weekStart(d.session.started_at);
    workoutsPerWeek.set(week, (workoutsPerWeek.get(week) ?? 0) + 1);
  });

  const prsPerSession = new Map<string, Set<string>>();
  records.forEach((r) => prsPerSession.set(r.date, (prsPerSession.get(r.date) ?? new Set()).add(r.exercise_name)));

  const legWeeks = working
    .filter((d) => d.logs.some((l) => LEG_MUSCLE.test(muscles.get(l.exercise_name) ?? '')))
    .map((d) => weekStart(d.session.started_at));

  const cardio = done.map((d) => d.session.cardio_summary).filter((c) => c && c.entries > 0);

  return {
    max_weight_kg: maxOf(allLogs.map((l) => l.weight_kg)),
    working_sets: allLogs.length,
    personal_records: records.length,
    best_session_volume_kg: maxOf(working.map((d) => WorkoutCalculatorService.totalEffectiveVolume(d.logs))),
    workouts_completed: done.length,
    best_streak_days: longestRun(done.map((d) => localDay(d.session.started_at)), 1),
    perfect_weeks: [...workoutsPerWeek.values()].filter((count) => count >= 4).length,
    best_leg_week_streak: longestRun(legWeeks, 7),
    cardio_workouts: cardio.length,
    cardio_km: round1(cardio.reduce((sum, c) => sum + (c?.total_distance_km ?? 0), 0)),
    cardio_minutes: Math.round(cardio.reduce((sum, c) => sum + (c?.total_minutes ?? 0), 0)),
    dropsets: allLogs.filter((l) => l.set_type === 'dropset').length,
    bisets: allLogs.filter((l) => l.set_type === 'biset').length,
    weekend_workouts: done.filter((d) => [0, 6].includes(new Date(d.session.started_at).getDay())).length,
    early_workouts: done.filter((d) => hourOf(d) < 6).length,
    late_workouts: done.filter((d) => hourOf(d) >= 22).length,
    max_prs_in_session: maxOf([...prsPerSession.values()].map((s) => s.size)),
    max_bench_kg: maxOf(allLogs.filter((l) => BENCH.test(l.exercise_name)).map((l) => l.weight_kg)),
    distinct_bros_nudged: new Set(nudges.map((n) => n.receiver_id).filter((id) => id && id !== 'ALL')).size,
    nudge_days: new Set(nudges.map((n) => toLocalDateString(new Date(n.created_at)))).size,
  };
}
