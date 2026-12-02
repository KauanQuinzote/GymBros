import { CardioSessionSummary, SetType, WorkoutSession, WorkoutSetLog } from '../../../shared/types';
import { SessionWithLogs } from '../../workout/domain/analytics';

let seq = 0;

export const log = (
  exercise: string,
  weight: number,
  reps = 8,
  setType?: SetType,
  extra: Partial<WorkoutSetLog> = {}
): WorkoutSetLog => {
  seq += 1;
  return {
    id: `log-${seq}`,
    session_id: 'pending',
    exercise_name: exercise,
    set_number: 1,
    weight_kg: weight,
    reps,
    ...(setType ? { set_type: setType } : {}),
    created_at: '2026-11-01T12:00:00.000Z',
    ...extra,
  };
};

/** `startedAt` em horário local de São Paulo, ex.: '2026-11-10T18:00'. */
export const session = (
  startedAt: string,
  logs: WorkoutSetLog[] = [],
  extra: Partial<WorkoutSession> & { cardio?: Partial<CardioSessionSummary> } = {}
): SessionWithLogs => {
  seq += 1;
  const id = `session-${seq}`;
  const started = new Date(startedAt);
  const { cardio, ...rest } = extra;
  return {
    session: {
      id,
      user_id: 'bro-1',
      routine_name: 'Treino',
      status: 'completed',
      bro_points_earned: 100,
      started_at: started.toISOString(),
      ended_at: new Date(started.getTime() + 60 * 60 * 1000).toISOString(),
      ...(cardio
        ? {
            cardio_summary: {
              entries: 1,
              total_minutes: 0,
              total_distance_km: 0,
              total_calories: 0,
              modalities: ['treadmill'],
              ...cardio,
            },
          }
        : {}),
      ...rest,
    },
    logs: logs.map((l) => ({ ...l, session_id: id })),
  };
};

/** Sessões em dias seguidos a partir de `firstDay` (YYYY-MM-DD), às 18h. */
export const consecutiveDays = (firstDay: string, count: number): SessionWithLogs[] =>
  Array.from({ length: count }, (_, i) => {
    const d = new Date(`${firstDay}T18:00`);
    d.setDate(d.getDate() + i);
    return session(d.toISOString(), [log('Supino Reto', 40)]);
  });
