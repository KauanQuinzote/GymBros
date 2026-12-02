import { WorkoutRoutine, WorkoutSetLog } from '../../../shared/types';
import { SessionWithLogs } from '../domain/analytics';
import {
  ComparisonReference,
  buildComparisonRows,
  computeComparisonMetrics,
  percentileFromDeciles,
} from '../domain/comparison';

const NOW = new Date(2026, 11, 1, 10, 0, 0); // 01/12/2026, horário local

const at = (daysAgo: number, hour = 18, minute = 0) => {
  const d = new Date(NOW);
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
};

let seq = 0;
const log = (exercise: string, weight: number, reps: number, extra: Partial<WorkoutSetLog> = {}): WorkoutSetLog => ({
  id: `log-${++seq}`,
  session_id: 'x',
  exercise_name: exercise,
  set_number: 1,
  weight_kg: weight,
  reps,
  created_at: at(0),
  ...extra,
});

const session = (
  daysAgo: number,
  logs: WorkoutSetLog[],
  opts: { minutes?: number; status?: 'completed' | 'in_progress'; cardioMinutes?: number } = {}
): SessionWithLogs => ({
  session: {
    id: `s-${++seq}`,
    user_id: 'u-1',
    routine_name: 'Treino',
    status: opts.status ?? 'completed',
    bro_points_earned: 10,
    started_at: at(daysAgo, 18),
    ended_at: at(daysAgo, 18, opts.minutes ?? 60),
    ...(opts.cardioMinutes
      ? { cardio_summary: { entries: 1, total_minutes: opts.cardioMinutes, total_distance_km: 3, total_calories: 200, modalities: ['treadmill'] } }
      : {}),
  },
  logs,
});

const routines: WorkoutRoutine[] = [
  {
    id: 'r-1',
    title: 'Inferiores',
    target_muscle: 'Pernas',
    exercises: [
      { id: 'e-1', name: 'Agachamento', defaultSets: 4, defaultReps: 10, targetMuscle: 'Quadríceps' },
      { id: 'e-2', name: 'Stiff', defaultSets: 3, defaultReps: 10, targetMuscle: '' },
    ],
  },
  {
    id: 'r-2',
    title: 'Peito',
    target_muscle: 'Peito',
    exercises: [{ id: 'e-3', name: 'Supino reto', defaultSets: 4, defaultReps: 10, targetMuscle: 'Peito' }],
  },
];

describe('computeComparisonMetrics', () => {
  it('should count workouts per week over the last 28 days only', () => {
    const data = [session(1, []), session(8, []), session(20, []), session(27, []), session(30, [])];
    expect(computeComparisonMetrics(data, routines, NOW).workouts_per_week).toBe(1);
  });

  it('should ignore sessions that are not completed', () => {
    const data = [session(1, []), session(2, [], { status: 'in_progress' })];
    expect(computeComparisonMetrics(data, routines, NOW).workouts_per_week).toBe(0.25);
  });

  it('should return null for every window metric when there is no workout in the last 28 days', () => {
    const m = computeComparisonMetrics([session(40, [])], routines, NOW);
    expect(m.workouts_per_week).toBeNull();
    expect(m.avg_duration_min).toBeNull();
    expect(m.sets_per_workout).toBeNull();
    expect(m.cardio_minutes).toBeNull();
  });

  it('should average duration only for workouts between 5 and 240 minutes', () => {
    const data = [session(1, [], { minutes: 50 }), session(2, [], { minutes: 70 }), session(3, [], { minutes: 2 }), session(4, [], { minutes: 400 })];
    expect(computeComparisonMetrics(data, routines, NOW).avg_duration_min).toBe(60);
  });

  it('should count working sets per workout without warm-up and feeder sets', () => {
    const data = [
      session(1, [log('Supino reto', 40, 12, { set_type: 'warmup' }), log('Supino reto', 60, 6, { set_type: 'feeder' }), log('Supino reto', 80, 10), log('Supino reto', 80, 8)]),
      session(2, [log('Supino reto', 80, 10), log('Supino reto', 80, 9), log('Supino reto', 80, 8), log('Supino reto', 80, 8)]),
      session(3, []),
    ];
    expect(computeComparisonMetrics(data, routines, NOW).sets_per_workout).toBe(3);
  });

  it('should compute leg progression as the median % change of best estimated 1RM between the two windows', () => {
    const data = [
      session(40, [log('Agachamento', 100, 1), log('Stiff', 80, 1), log('Supino reto', 60, 1)]),
      session(5, [log('Agachamento', 110, 1), log('Stiff', 84, 1), log('Supino reto', 90, 1)]),
    ];
    expect(computeComparisonMetrics(data, routines, NOW).leg_progress_pct).toBe(7.5);
  });

  it('should ignore implausible loads and return null without legs in both windows', () => {
    const data = [session(40, [log('Agachamento', 100, 1)]), session(5, [log('Agachamento', 900, 1), log('Supino reto', 80, 5)])];
    expect(computeComparisonMetrics(data, routines, NOW).leg_progress_pct).toBeNull();
  });

  it('should find the best streak of consecutive days across the whole history', () => {
    const data = [session(60, []), session(59, []), session(58, []), session(57, []), session(10, []), session(9, []), session(1, [])];
    expect(computeComparisonMetrics(data, routines, NOW).best_streak_days).toBe(4);
  });

  it('should count the current streak ending today or yesterday', () => {
    const data = [session(10, []), session(3, []), session(2, []), session(1, [])];
    expect(computeComparisonMetrics(data, routines, NOW).current_streak_days).toBe(3);
    expect(computeComparisonMetrics([...data, session(0, [])], routines, NOW).current_streak_days).toBe(4);
  });

  it('should reset the current streak after a missed day', () => {
    const data = [session(5, []), session(4, []), session(2, [])];
    expect(computeComparisonMetrics(data, routines, NOW).current_streak_days).toBe(0);
    expect(computeComparisonMetrics([], routines, NOW).current_streak_days).toBeNull();
  });

  it('should sum cardio minutes in the window and return null when there is none', () => {
    const data = [session(1, [], { cardioMinutes: 25 }), session(3, [], { cardioMinutes: 20 }), session(35, [], { cardioMinutes: 60 })];
    expect(computeComparisonMetrics(data, routines, NOW).cardio_minutes).toBe(45);
    expect(computeComparisonMetrics([session(1, [])], routines, NOW).cardio_minutes).toBeNull();
  });
});

describe('percentileFromDeciles', () => {
  const deciles = [1, 2, 3, 4, 5, 6, 7, 8, 9];

  it('should interpolate between deciles', () => {
    expect(percentileFromDeciles(5, deciles)).toBe(50);
    expect(percentileFromDeciles(2.5, deciles)).toBe(25);
  });

  it('should saturate below the first and above the last decile', () => {
    expect(percentileFromDeciles(0.2, deciles)).toBe(5);
    expect(percentileFromDeciles(30, deciles)).toBe(95);
  });

  it('should place a value in the middle of a run of equal deciles', () => {
    expect(percentileFromDeciles(2, [1, 2, 2, 2, 5, 6, 7, 8, 9])).toBe(30);
  });
});

describe('buildComparisonRows', () => {
  const ref = (n: number, deciles: number[]): ComparisonReference => ({ n, metrics: { workouts_per_week: { n, deciles } } });

  it('should describe your position against the app and the group', () => {
    const rows = buildComparisonRows(
      { workouts_per_week: 4 },
      ref(120, [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5]),
      ref(5, [2, 2.25, 2.5, 2.75, 3, 3.25, 3.5, 3.75, 4])
    );
    const row = rows.find((r) => r.key === 'workouts_per_week')!;
    expect(row.mine).toBe('4');
    expect(row.app).toEqual({ median: '3', percentile: 70, text: 'Mais que 70% do app' });
    expect(row.group).toEqual({ median: '3', percentile: 90, text: 'Mais que 90% do grupo' });
  });

  it('should explain when a reference has too few people or is missing', () => {
    const rows = buildComparisonRows({ workouts_per_week: 2 }, { n: 3, metrics: { workouts_per_week: null } }, null);
    const row = rows.find((r) => r.key === 'workouts_per_week')!;
    expect(row.app).toEqual({ median: null, percentile: null, text: 'Poucos bros ativos para comparar' });
    expect(row.group).toBeNull();
  });

  it('should use the extremes wording outside the typical range', () => {
    const rows = buildComparisonRows({ workouts_per_week: 9 }, ref(50, [1, 2, 3, 4, 5, 6, 7, 8, 8.5]), null);
    expect(rows[0].app?.text).toBe('Entre os 10% que mais treinam no app');
  });

  it('should say when you have no value for a metric', () => {
    const rows = buildComparisonRows({ cardio_minutes: null }, { n: 50, metrics: { cardio_minutes: { n: 30, deciles: [10, 20, 30, 40, 50, 60, 70, 80, 90] } } }, null);
    const row = rows.find((r) => r.key === 'cardio_minutes')!;
    expect(row.mine).toBe('—');
    expect(row.empty).toBe('Sem cardio nas últimas 4 semanas');
    expect(row.app?.percentile).toBeNull();
    expect(row.app?.median).toBe('50 min');
  });
});
