import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  PENDING_PROFILE_STATS_KEY,
  clearPendingStats,
  getPendingStats,
  markPendingStats,
} from '../services/pendingProfileStats';

describe('pendingProfileStats (issue #42)', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('começa sem pendências', async () => {
    expect(await getPendingStats()).toEqual({});
  });

  it('marca campos pendentes por perfil, sem repetir', async () => {
    await markPendingStats('p1', ['bro_points']);
    await markPendingStats('p1', ['bro_points', 'streak']);
    await markPendingStats('p2', ['last_workout_date']);

    expect(await getPendingStats()).toEqual({
      p1: ['bro_points', 'streak'],
      p2: ['last_workout_date'],
    });
  });

  it('limpa só os campos enviados e remove o perfil quando não sobra nada', async () => {
    await markPendingStats('p1', ['bro_points', 'streak']);

    await clearPendingStats('p1', ['bro_points']);
    expect(await getPendingStats()).toEqual({ p1: ['streak'] });

    await clearPendingStats('p1', ['streak']);
    expect(await getPendingStats()).toEqual({});
  });

  it('não perde marcações feitas ao mesmo tempo (operações em fila)', async () => {
    await Promise.all([
      markPendingStats('p1', ['bro_points']),
      markPendingStats('p1', ['streak']),
      markPendingStats('p1', ['last_workout_date']),
    ]);

    expect((await getPendingStats()).p1?.sort()).toEqual(['bro_points', 'last_workout_date', 'streak']);
  });

  it('trata conteúdo corrompido no armazenamento como "sem pendências"', async () => {
    await AsyncStorage.setItem(PENDING_PROFILE_STATS_KEY, '{nao e json');
    expect(await getPendingStats()).toEqual({});

    await markPendingStats('p1', ['bro_points']);
    expect(await getPendingStats()).toEqual({ p1: ['bro_points'] });
  });
});
