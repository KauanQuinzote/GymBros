import { computeAchievementStats } from '../domain/achievements';
import { WorkoutRoutine } from '../../../shared/types';
import { consecutiveDays, log, session } from '../__fixtures__/achievements';

const stats = (sessions = [] as ReturnType<typeof session>[], extra: Partial<Parameters<typeof computeAchievementStats>[0]> = {}) =>
  computeAchievementStats({ sessions, routines: [], nudges: [], ...extra });

describe('computeAchievementStats', () => {
  it('começa zerado sem histórico', () => {
    const s = stats();
    expect(Object.values(s).every((v) => v === 0)).toBe(true);
  });

  it('ignora aquecimento e feeder em carga, séries e volume', () => {
    const s = stats([
      session('2026-11-10T18:00', [
        log('Agachamento', 200, 5, 'warmup'),
        log('Agachamento', 150, 3, 'feeder'),
        log('Agachamento', 100, 10),
        log('Agachamento', 90, 10, 'normal'),
      ]),
    ]);
    expect(s.max_weight_kg).toBe(100);
    expect(s.working_sets).toBe(2);
    expect(s.best_session_volume_kg).toBe(1900);
  });

  it('ignora cargas acima de 500 kg', () => {
    expect(stats([session('2026-11-10T18:00', [log('Leg Press', 900, 10)])]).max_weight_kg).toBe(0);
  });

  it('conta só sessões concluídas', () => {
    const open = session('2026-11-10T18:00', [log('Supino', 80)], { status: 'in_progress' });
    const s = stats([open, session('2026-11-11T18:00', [log('Supino', 60)])]);
    expect(s.workouts_completed).toBe(1);
    expect(s.max_weight_kg).toBe(60);
  });

  it('conta recordes e o máximo de recordes num treino', () => {
    const s = stats([
      session('2026-11-01T18:00', [log('Supino', 60), log('Remada', 50), log('Agachamento', 80)]),
      session('2026-11-03T18:00', [log('Supino', 70), log('Remada', 55), log('Agachamento', 90)]),
      session('2026-11-05T18:00', [log('Supino', 75)]),
    ]);
    expect(s.personal_records).toBe(4);
    expect(s.max_prs_in_session).toBe(3);
  });

  it('mede o maior supino para o Iron Bro', () => {
    const s = stats([session('2026-11-01T18:00', [log('Supino Reto', 102.5, 1), log('Agachamento', 140, 3)])]);
    expect(s.max_bench_kg).toBe(102.5);
  });

  it('mede a maior sequência de dias seguidos, mesmo que já tenha quebrado', () => {
    const s = stats([
      ...consecutiveDays('2026-10-01', 5),
      ...consecutiveDays('2026-10-20', 2),
      session('2026-10-20T07:00', [log('Supino', 40)]), // segundo treino no mesmo dia
    ]);
    expect(s.best_streak_days).toBe(5);
  });

  it('conta semanas com 4 ou mais treinos (semana começa na segunda)', () => {
    // 02/11/2026 é segunda-feira
    const s = stats([...consecutiveDays('2026-11-02', 4), ...consecutiveDays('2026-11-13', 3)]);
    expect(s.perfect_weeks).toBe(1);
  });

  it('mede semanas seguidas com treino de perna pelas fichas', () => {
    const routines: WorkoutRoutine[] = [{
      id: 'r1', title: 'Inferiores', target_muscle: 'Pernas',
      exercises: [{ id: 'e1', name: 'Agachamento', defaultSets: 4, defaultReps: 10, targetMuscle: 'Pernas' }],
    }];
    const s = stats(
      [
        session('2026-11-02T18:00', [log('Agachamento', 80)]),
        session('2026-11-10T18:00', [log('Agachamento', 80)]),
        session('2026-11-18T18:00', [log('Agachamento', 80, 8, 'warmup')]), // só aquecimento: não conta
        session('2026-11-24T18:00', [log('Agachamento', 80)]),
      ],
      { routines }
    );
    expect(s.best_leg_week_streak).toBe(2);
  });

  it('soma cardio, drop-sets, bi-sets e treinos de fim de semana, madrugada e noite', () => {
    const s = stats([
      session('2026-11-07T05:30', [log('Supino', 60, 8, 'dropset')], { cardio: { total_minutes: 30, total_distance_km: 5.5 } }), // sábado
      session('2026-11-09T22:15', [log('Rosca', 20, 10, 'biset'), log('Tríceps', 20, 10, 'biset')], { cardio: { total_minutes: 20, total_distance_km: 3 } }),
    ]);
    expect(s.cardio_workouts).toBe(2);
    expect(s.cardio_minutes).toBe(50);
    expect(s.cardio_km).toBe(8.5);
    expect(s.dropsets).toBe(1);
    expect(s.bisets).toBe(2);
    expect(s.weekend_workouts).toBe(1);
    expect(s.early_workouts).toBe(1);
    expect(s.late_workouts).toBe(1);
  });

  it('conta bros distintos e dias distintos de provocação, ignorando broadcast', () => {
    const s = stats([], {
      nudges: [
        { receiver_id: 'bro-2', created_at: '2026-11-10T15:00:00.000Z' },
        { receiver_id: 'bro-2', created_at: '2026-11-10T16:00:00.000Z' },
        { receiver_id: 'bro-3', created_at: '2026-11-11T15:00:00.000Z' },
        { receiver_id: 'ALL', created_at: '2026-11-12T15:00:00.000Z' },
      ],
    });
    expect(s.distinct_bros_nudged).toBe(2);
    expect(s.nudge_days).toBe(3);
  });
});
