import AsyncStorage from '@react-native-async-storage/async-storage';
import { LocalStorageService } from '../storage';
import { WorkoutSetLog } from '../../types';

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(),
    setItem: jest.fn(),
  },
}));

const log = (overrides: Partial<WorkoutSetLog>): WorkoutSetLog => ({
  id: 'l',
  session_id: 'session-1',
  exercise_name: 'Supino Reto',
  set_number: 1,
  weight_kg: 80,
  reps: 10,
  created_at: '2026-11-29T10:00:00.000Z',
  ...overrides,
});

const mockStore = (logs: WorkoutSetLog[]) => {
  (AsyncStorage.getItem as jest.Mock).mockImplementation(async (key: string) => {
    if (key === '@mybroth_sessions') return JSON.stringify([{ id: 'session-1' }]);
    if (key === '@mybroth_sets_session-1') return JSON.stringify(logs);
    return null;
  });
};

describe('LocalStorageService.getLastExerciseLog com séries avançadas', () => {
  beforeEach(() => jest.clearAllMocks());

  it('skips trailing warmup/feeder sets and returns the last working set', async () => {
    mockStore([
      log({ id: 'a', weight_kg: 100, set_type: 'normal' }),
      log({ id: 'b', weight_kg: 40, set_type: 'warmup' }),
      log({ id: 'c', weight_kg: 60, set_type: 'feeder' }),
    ]);

    await expect(LocalStorageService.getLastExerciseLog('Supino Reto')).resolves.toEqual(
      expect.objectContaining({ id: 'a', weight_kg: 100 })
    );
  });

  it('falls back to the last log when only warmup sets exist', async () => {
    mockStore([log({ id: 'w', weight_kg: 30, set_type: 'warmup' })]);

    await expect(LocalStorageService.getLastExerciseLog('Supino Reto')).resolves.toEqual(
      expect.objectContaining({ id: 'w' })
    );
  });
});
