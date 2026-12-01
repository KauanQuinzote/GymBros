import { LocalStorageService } from '../../../shared/services/storage';
import { WorkoutAnalyticsRepository } from '../services/workoutAnalyticsRepository';

jest.mock('../../../shared/services/storage', () => ({
  LocalStorageService: {
    getSessions: jest.fn(),
    getSetLogs: jest.fn(),
    getRoutines: jest.fn(),
  },
}));

const storage = LocalStorageService as jest.Mocked<typeof LocalStorageService>;

const session = (id: string, user: string, status: 'completed' | 'in_progress' = 'completed') => ({
  id,
  user_id: user,
  routine_name: 'Treino',
  status,
  bro_points_earned: 0,
  started_at: '2026-11-29T18:00:00.000Z',
  ended_at: '2026-11-29T19:00:00.000Z',
});

describe('WorkoutAnalyticsRepository', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    WorkoutAnalyticsRepository.clearCache();
    storage.getSetLogs.mockImplementation(async (id: string) => [
      { id: `${id}-l`, session_id: id, exercise_name: 'Supino', set_number: 1, weight_kg: 80, reps: 8, created_at: '' },
    ]);
    storage.getRoutines.mockResolvedValue([]);
  });

  it('loads only completed sessions of the given user, with their logs', async () => {
    storage.getSessions.mockResolvedValue([
      session('a', 'u-1'),
      session('b', 'u-2'),
      session('c', 'u-1', 'in_progress'),
    ]);

    const { sessions } = await WorkoutAnalyticsRepository.load('u-1');

    expect(sessions.map((s) => s.session.id)).toEqual(['a']);
    expect(sessions[0].logs[0].session_id).toBe('a');
    expect(storage.getSetLogs).toHaveBeenCalledTimes(1);
  });

  it('memoizes while the sessions do not change', async () => {
    storage.getSessions.mockResolvedValue([session('a', 'u-1')]);

    await WorkoutAnalyticsRepository.load('u-1');
    await WorkoutAnalyticsRepository.load('u-1');
    expect(storage.getSetLogs).toHaveBeenCalledTimes(1);

    storage.getSessions.mockResolvedValue([session('a', 'u-1'), session('d', 'u-1')]);
    await WorkoutAnalyticsRepository.load('u-1');
    expect(storage.getSetLogs).toHaveBeenCalledTimes(3);
  });
});
