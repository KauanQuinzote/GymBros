import { WorkoutRoutine, WorkoutSession, WorkoutSetLog } from '../../../shared/types';
import {
  SessionWithLogs,
  buildOverloadSeries,
  detectPersonalRecords,
  estimateOneRepMaxEpley,
  frequencyBuckets,
  periodRange,
  progressionStatus,
  rankExercises,
  currentWeekDays,
  weekSummary,
  summarizePeriod,
  weeklyMuscleSets,
} from '../domain/analytics';

const NOW = new Date(2026, 11, 1, 10, 0, 0); // 01/12/2026 (terça), horário local

const day = (daysAgo: number, hour = 18) => {
  const d = new Date(NOW);
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, 0, 0, 0);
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
  created_at: '2026-01-01T00:00:00.000Z',
  ...extra,
});

const session = (daysAgo: number, logs: WorkoutSetLog[], id = `s-${daysAgo}`): SessionWithLogs => ({
  session: {
    id,
    user_id: 'u-1',
    routine_name: 'Treino',
    status: 'completed',
    bro_points_earned: 100,
    started_at: day(daysAgo),
    ended_at: day(daysAgo, 19),
  } as WorkoutSession,
  logs: logs.map((l) => ({ ...l, session_id: id })),
});

describe('estimateOneRepMaxEpley', () => {
  it('should calculate 1RM correctly using Epley formula (weight * (1 + reps/30))', () => {
    expect(estimateOneRepMaxEpley(100, 10)).toBeCloseTo(133.3, 1);
    expect(estimateOneRepMaxEpley(80, 5)).toBeCloseTo(93.3, 1);
    expect(estimateOneRepMaxEpley(140, 1)).toBe(140);
  });
});

describe('periodRange', () => {
  it('returns the current and the previous window of the same length', () => {
    const { start, previousStart } = periodRange('1m', NOW);
    expect(start!.getTime()).toBe(new Date(2026, 10, 1, 10).getTime());
    expect(previousStart!.getTime()).toBe(new Date(2026, 9, 2, 10).getTime());
  });

  it('has no bounds for "all"', () => {
    expect(periodRange('all', NOW)).toEqual({ start: null, previousStart: null });
  });
});

describe('summarizePeriod', () => {
  it('should aggregate monthly volume accurately from raw workout logs', () => {
    const data = [
      session(3, [log('Supino', 100, 10), log('Supino', 40, 15, { set_type: 'warmup' })]),
      session(10, [log('Agachamento', 120, 5), log('Agachamento', 120, 5)]),
      session(45, [log('Supino', 90, 10)]), // fora do último mês
    ];

    const summary = summarizePeriod(data, periodRange('1m', NOW).start, NOW);

    expect(summary.workouts).toBe(2);
    expect(summary.tonnageKg).toBe(1000 + 1200);
  });

  it('counts only completed sessions', () => {
    const inProgress = session(1, [log('Supino', 100, 10)]);
    inProgress.session.status = 'in_progress';

    expect(summarizePeriod([inProgress], null, NOW).workouts).toBe(0);
  });
});

describe('buildOverloadSeries', () => {
  it('keeps one point per session with the best e1RM, max weight and volume of the exercise', () => {
    const data = [
      session(14, [log('Supino', 80, 10), log('Supino', 85, 6)]),
      session(7, [log('Supino', 85, 8), log('Supino', 40, 20, { set_type: 'warmup' })]),
      session(2, [log('Remada', 60, 10)]),
    ];

    const series = buildOverloadSeries(data, 'Supino');

    expect(series).toHaveLength(2);
    expect(series[0]).toEqual(
      expect.objectContaining({ exercise_name: 'Supino', max_weight_kg: 85, estimated_1rm: 106.7, total_volume_kg: 1310 })
    );
    expect(series[1]).toEqual(expect.objectContaining({ max_weight_kg: 85, estimated_1rm: 107.7, total_volume_kg: 680 }));
    expect(series[0].date < series[1].date).toBe(true);
  });
});

describe('progressionStatus', () => {
  const point = (daysAgo: number, e1rm: number) => ({
    date: day(daysAgo),
    exercise_name: 'Supino',
    max_weight_kg: e1rm,
    estimated_1rm: e1rm,
    total_volume_kg: 0,
  });

  it('needs at least 3 sessions to judge', () => {
    expect(progressionStatus([point(7, 100), point(1, 105)], NOW).kind).toBe('insufficient');
  });

  it('flags progress when the best e1RM is recent and above the start of the window', () => {
    const status = progressionStatus([point(21, 100), point(14, 102), point(2, 106)], NOW);
    expect(status).toEqual(expect.objectContaining({ kind: 'progressing', deltaPct: 6 }));
  });

  it('flags a plateau when no new best happened for 3+ weeks across 2+ sessions', () => {
    const status = progressionStatus([point(40, 100), point(30, 110), point(14, 108), point(3, 109)], NOW);
    expect(status).toEqual(expect.objectContaining({ kind: 'stalled', weeksSinceBest: 4 }));
  });
});

describe('detectPersonalRecords', () => {
  it('marks a set as PR only when it beats every previous e1RM of the exercise', () => {
    const data = [
      session(20, [log('Supino', 80, 10)]), // primeira vez: linha de base, não é PR
      session(10, [log('Supino', 85, 10), log('Supino', 120, 3, { set_type: 'warmup' })]),
      session(5, [log('Supino', 80, 8)]),
      session(1, [log('Supino', 90, 8)]),
    ];

    const prs = detectPersonalRecords(data);

    expect(prs.map((p) => [p.weight_kg, p.reps])).toEqual([
      [90, 8],
      [85, 10],
    ]);
    expect(prs[0]).toEqual(expect.objectContaining({ exercise_name: 'Supino', previous_best_1rm: 113.3 }));
  });
});

describe('frequencyBuckets', () => {
  it('groups by week for short periods and reports the weekly average', () => {
    const sessions = [session(0, []), session(1, []), session(8, []), session(15, [])];
    const result = frequencyBuckets(sessions, '1m', NOW);

    expect(result.unit).toBe('week');
    expect(result.buckets).toHaveLength(5);
    expect(result.buckets[result.buckets.length - 1].count).toBe(2);
    expect(result.average).toBeCloseTo(0.8, 1);
  });

  it('groups by month for long periods', () => {
    const result = frequencyBuckets([session(0, []), session(40, [])], '6m', NOW);

    expect(result.unit).toBe('month');
    expect(result.buckets).toHaveLength(6);
    expect(result.buckets[5]).toEqual(expect.objectContaining({ label: 'dez', count: 1 }));
  });
});

describe('weeklyMuscleSets', () => {
  const routines: WorkoutRoutine[] = [
    {
      id: 'r-1',
      title: 'Peito',
      target_muscle: 'Peito',
      exercises: [
        { id: 'e1', name: 'Supino', defaultSets: 4, defaultReps: 8, targetMuscle: 'Peito' },
        { id: 'e2', name: 'Remada', defaultSets: 4, defaultReps: 8, targetMuscle: 'Costas' },
      ],
    },
  ];

  it('counts working sets of the last 7 days per target muscle', () => {
    const data = [
      session(2, [log('Supino', 80, 10), log('Supino', 80, 10), log('Supino', 30, 15, { set_type: 'warmup' })]),
      session(5, [log('Remada', 60, 10), log('Rosca', 20, 12)]),
      session(9, [log('Supino', 80, 10)]), // fora dos 7 dias
    ];

    expect(weeklyMuscleSets(data, routines, NOW)).toEqual([
      { muscle: 'Peito', sets: 2 },
      { muscle: 'Costas', sets: 1 },
      { muscle: 'Outros', sets: 1 },
    ]);
  });
});

describe('rankExercises', () => {
  it('orders exercises by how many sessions trained them', () => {
    const data = [
      session(1, [log('Supino', 80, 10), log('Supino', 80, 10)]),
      session(3, [log('Supino', 80, 10), log('Remada', 60, 10)]),
      session(5, [log('Agachamento', 100, 5)]),
    ];

    expect(rankExercises(data)).toEqual(['Supino', 'Agachamento', 'Remada']);
  });
});

describe('currentWeekDays', () => {
  it('marks trained days, today and the rest of the week (Monday first)', () => {
    // NOW = terça 01/12; segunda 30/11 treinou; hoje ainda não.
    const days = currentWeekDays([session(1, [])], NOW);
    expect(days.map((d) => d.state)).toEqual(['done', 'today', 'future', 'future', 'future', 'future', 'future']);
    expect(days.map((d) => d.label).join('')).toBe('STQQSSD');
  });

  it('shows today as done once there is a workout today', () => {
    expect(currentWeekDays([session(0, [])], NOW)[1].state).toBe('done');
  });
});

describe('weekSummary', () => {
  it('compares the last 7 days with the previous 7 (workouts, volume and minutes)', () => {
    const data = [
      session(1, [log('Supino', 100, 10)]),
      session(3, [log('Supino', 100, 5)]),
      session(9, [log('Supino', 80, 10)]),
      session(20, [log('Supino', 80, 10)]),
    ];

    expect(weekSummary(data, NOW)).toEqual({
      current: { workouts: 2, tonnageKg: 1500, minutes: 120 },
      previous: { workouts: 1, tonnageKg: 800, minutes: 60 },
    });
  });
});
