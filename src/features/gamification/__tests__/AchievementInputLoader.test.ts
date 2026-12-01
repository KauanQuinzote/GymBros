/**
 * @jest-environment jsdom
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AchievementInputLoader, NUDGE_HISTORY_KEY } from '../services/AchievementInputLoader';
import { WorkoutAnalyticsRepository } from '../../workout/services/workoutAnalyticsRepository';

describe('AchievementInputLoader', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    WorkoutAnalyticsRepository.clearCache();
  });

  it('usa a chave do histórico de provocações do Chilling', () => {
    expect(NUDGE_HISTORY_KEY).toBe('@gymbros_nudges_history');
  });

  it('carrega só as provocações enviadas pelo perfil', async () => {
    await AsyncStorage.setItem(NUDGE_HISTORY_KEY, JSON.stringify([
      { id: 'n1', sender_id: 'bro-1', receiver_id: 'bro-2', created_at: '2026-11-10T15:00:00.000Z' },
      { id: 'n2', sender_id: 'bro-2', receiver_id: 'bro-1', created_at: '2026-11-10T16:00:00.000Z' },
    ]));

    const input = await AchievementInputLoader.load('bro-1');

    expect(input.nudges).toEqual([{ receiver_id: 'bro-2', created_at: '2026-11-10T15:00:00.000Z' }]);
    expect(input.sessions).toEqual([]);
  });

  it('ignora histórico de provocações inválido', async () => {
    await AsyncStorage.setItem(NUDGE_HISTORY_KEY, '{quebrado');
    expect((await AchievementInputLoader.load('bro-1')).nudges).toEqual([]);
  });
});
