import AsyncStorage from '@react-native-async-storage/async-storage';
import { LocalStorageService } from '../storage';

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: { getItem: jest.fn(), setItem: jest.fn() },
}));

const set = (id: string, exercise: string, weight: number, extra = {}) => ({
  id, session_id: 'x', exercise_name: exercise, set_number: 1, weight_kg: weight, reps: 8, created_at: '', ...extra,
});

describe('LocalStorageService.getPreviousExerciseLogs', () => {
  beforeEach(() => {
    (AsyncStorage.getItem as jest.Mock).mockImplementation(async (key: string) => {
      if (key === '@mybroth_sessions') return JSON.stringify([{ id: 'now' }, { id: 'last' }, { id: 'older' }]);
      if (key === '@mybroth_sets_now') return JSON.stringify([set('n1', 'Supino', 90)]);
      if (key === '@mybroth_sets_last') return JSON.stringify([set('a', 'Remada', 60)]);
      if (key === '@mybroth_sets_older') {
        return JSON.stringify([set('w', 'Supino', 40, { set_type: 'warmup' }), set('b', 'Supino', 80), set('c', 'Supino', 82.5)]);
      }
      return null;
    });
  });

  it('returns the working sets of the latest other session that trained the exercise', async () => {
    const logs = await LocalStorageService.getPreviousExerciseLogs('Supino', 'now');
    expect(logs.map((l) => l.id)).toEqual(['b', 'c']);
  });

  it('returns an empty list when the exercise was never trained before', async () => {
    await expect(LocalStorageService.getPreviousExerciseLogs('Agachamento', 'now')).resolves.toEqual([]);
  });
});
