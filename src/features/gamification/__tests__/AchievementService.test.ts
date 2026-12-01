/**
 * @jest-environment jsdom
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AchievementService } from '../services/AchievementService';
import { AchievementStateRepository } from '../repositories/AchievementStateRepository';
import { AchievementStatsInput } from '../domain/achievements';
import { consecutiveDays, log, session } from '../__fixtures__/achievements';

const input = (sessions = [] as ReturnType<typeof session>[], nudges: AchievementStatsInput['nudges'] = []): AchievementStatsInput => ({
  sessions,
  routines: [],
  nudges,
});

describe('AchievementService', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    AchievementService.resetForTests();
  });

  it('na primeira avaliação marca o histórico como desbloqueado, sem pontos e sem celebração', async () => {
    const grant = jest.fn().mockResolvedValue(undefined);
    const events: string[] = [];
    AchievementService.subscribe((e) => events.push(e.type));

    const result = await AchievementService.sync('bro-1', input(consecutiveDays('2026-11-01', 3)), grant);

    expect(result.baseline).toBe(true);
    expect(result.newlyUnlocked).toEqual([]);
    expect(result.baselineCount).toBeGreaterThan(0);
    expect(grant).not.toHaveBeenCalled();
    expect(events).toEqual(['baseline']);
    const state = await AchievementStateRepository.get('bro-1');
    expect(state.unlocked['consistency-streak-3']).toBeDefined();
    expect(state.initialized_at).not.toBeNull();
  });

  it('depois do cálculo inicial, credita os pontos das conquistas novas uma única vez', async () => {
    const grant = jest.fn().mockResolvedValue(undefined);
    await AchievementService.sync('bro-1', input(), grant);

    const first = await AchievementService.sync('bro-1', input([session('2026-11-01T18:00', [log('Supino', 40)])]), grant);
    expect(first.newlyUnlocked.map((a) => a.id)).toEqual(['strength-max-weight-40', 'consistency-workouts-1']);
    expect(grant).toHaveBeenCalledTimes(1);
    expect(grant).toHaveBeenCalledWith(20);

    const again = await AchievementService.sync('bro-1', input([session('2026-11-01T18:00', [log('Supino', 40)])]), grant);
    expect(again.newlyUnlocked).toEqual([]);
    expect(grant).toHaveBeenCalledTimes(1);
  });

  it('emite as conquistas novas para a celebração', async () => {
    await AchievementService.sync('bro-1', input());
    const unlocked: string[][] = [];
    AchievementService.subscribe((e) => e.type === 'unlocked' && unlocked.push(e.achievements.map((a) => a.id)));

    await AchievementService.sync('bro-1', input([], [{ receiver_id: 'bro-2', created_at: '2026-11-10T15:00:00.000Z' }]));

    expect(unlocked).toEqual([['social-distinct-bros-1']]);
  });

  it('mantém o estado separado por perfil', async () => {
    await AchievementService.sync('bro-1', input(consecutiveDays('2026-11-01', 3)));
    await AchievementService.sync('bro-2', input());

    expect(Object.keys((await AchievementStateRepository.get('bro-1')).unlocked).length).toBeGreaterThan(0);
    expect((await AchievementStateRepository.get('bro-2')).unlocked).toEqual({});
  });

  it('salva o desbloqueio antes de creditar, então uma falha no crédito não duplica pontos depois', async () => {
    await AchievementService.sync('bro-1', input());
    const failing = jest.fn().mockRejectedValue(new Error('offline'));
    await AchievementService.sync('bro-1', input([session('2026-11-01T18:00', [log('Supino', 40)])]), failing);

    const grant = jest.fn().mockResolvedValue(undefined);
    await AchievementService.sync('bro-1', input([session('2026-11-01T18:00', [log('Supino', 40)])]), grant);
    expect(grant).not.toHaveBeenCalled();
  });

  it('processa chamadas simultâneas em fila, sem creditar duas vezes', async () => {
    await AchievementService.sync('bro-1', input());
    const grant = jest.fn().mockResolvedValue(undefined);
    const data = input([session('2026-11-01T18:00', [log('Supino', 40)])]);

    await Promise.all([AchievementService.sync('bro-1', data, grant), AchievementService.sync('bro-1', data, grant)]);

    expect(grant).toHaveBeenCalledTimes(1);
  });

  it('trata estado corrompido como primeira avaliação', async () => {
    await AsyncStorage.setItem('@gymbros_achievements_v2_bro-1', '{quebrado');
    const grant = jest.fn();
    const result = await AchievementService.sync('bro-1', input(consecutiveDays('2026-11-01', 3)), grant);
    expect(result.baseline).toBe(true);
    expect(grant).not.toHaveBeenCalled();
  });

  it('num perfil nunca avaliado, o treino que acabou de terminar fica fora do cálculo inicial e conta pontos', async () => {
    const grant = jest.fn().mockResolvedValue(undefined);
    const old = consecutiveDays('2026-10-01', 3);
    const justFinished = session('2026-11-20T18:00', [log('Supino', 40)]);

    const result = await AchievementService.sync('bro-1', input([...old, justFinished]), grant, undefined, {
      excludeSessionId: justFinished.session.id,
    });

    expect(result.baseline).toBe(true);
    expect(result.baselineCount).toBe(3); // carga de 40 kg, primeiro treino e sequência de 3 dias
    expect(result.newlyUnlocked.map((a) => a.id)).toEqual([]);
    expect(grant).not.toHaveBeenCalled();
  });

  it('o primeiro treino de um perfil novo desbloqueia "Primeiro Treino" com pontos', async () => {
    const grant = jest.fn().mockResolvedValue(undefined);
    const first = session('2026-11-20T18:00', [log('Supino', 40)]);

    const result = await AchievementService.sync('bro-1', input([first]), grant, undefined, { excludeSessionId: first.session.id });

    expect(result.baselineCount).toBe(0);
    expect(result.newlyUnlocked.map((a) => a.id)).toEqual(['strength-max-weight-40', 'consistency-workouts-1']);
    expect(grant).toHaveBeenCalledWith(20);
  });

  it('ensureBaseline faz o cálculo inicial uma vez só, sem pontos', async () => {
    const events: string[] = [];
    AchievementService.subscribe((e) => events.push(e.type));
    await AchievementService.ensureBaseline('bro-1', async () => input(consecutiveDays('2026-11-01', 3)));
    await AchievementService.ensureBaseline('bro-1', async () => input(consecutiveDays('2026-11-01', 5)));

    expect(events).toEqual(['baseline']);
    expect((await AchievementStateRepository.get('bro-1')).unlocked['consistency-streak-3']).toBeDefined();
  });
});
