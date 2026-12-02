/**
 * @jest-environment jsdom
 */
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { getPendingStats, markPendingStats } from '../services/pendingProfileStats';
import { LocalStorageService } from '../../../shared/services/storage';

// Issue #42: pontos/streak que não chegaram ao Supabase (sem internet) não podem sumir ao reabrir o app.
// Supabase configurado e mockado; AsyncStorage real (localStorage do jsdom).
const mockUpdateSelect = jest.fn();
const mockEq = jest.fn(() => ({ select: mockUpdateSelect }));
const mockUpdate = jest.fn(() => ({ eq: mockEq }));
const mockSelect = jest.fn();

const mockChannel: any = {
  on: jest.fn(() => mockChannel),
  subscribe: jest.fn(() => mockChannel),
  track: jest.fn().mockResolvedValue(undefined),
  untrack: jest.fn(),
};

jest.mock('../../../shared/services/supabaseClient', () => ({
  isSupabaseConfigured: true,
  supabase: {
    auth: {
      getSession: jest.fn().mockResolvedValue({
        data: { session: { user: { id: 'auth-1' } } },
        error: null,
      }),
      onAuthStateChange: jest.fn().mockReturnValue({
        data: { subscription: { unsubscribe: jest.fn() } },
      }),
    },
    from: jest.fn(() => ({ select: mockSelect, update: mockUpdate })),
    channel: jest.fn(() => mockChannel),
    removeChannel: jest.fn(),
  },
}));

const dbProfile = {
  id: 'profile-1',
  auth_user_id: 'auth-1',
  name: 'Ana Silva',
  initials: 'AS',
  avatar_color: '#0A84FF',
  pin_code: '1234',
  email: null,
  bro_points: 20,
  streak: 2,
  last_workout_date: '2026-11-01',
};

const networkError = { message: 'TypeError: Failed to fetch' };
const saved = { data: [{ id: dbProfile.id }], error: null };

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <AuthProvider>{children}</AuthProvider>
);

/** Abre o app (monta o provider) com o servidor devolvendo `serverProfile`. */
const openApp = async (serverProfile: Partial<typeof dbProfile> = {}) => {
  mockSelect.mockResolvedValue({ data: [{ ...dbProfile, ...serverProfile }], error: null });
  const hook = renderHook(() => useAuth(), { wrapper });
  await waitFor(() => expect(hook.result.current.activeProfile).not.toBeNull());
  return hook;
};

const cachedProfile = async () =>
  (await LocalStorageService.getProfiles()).find((p) => p.id === dbProfile.id);

describe('AuthContext - pontos ganhos offline (issue #42)', () => {
  let warnSpy: jest.SpyInstance;

  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    mockUpdateSelect.mockResolvedValue(saved);
    warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    warnSpy.mockRestore();
  });

  it('marca os pontos como pendentes quando o Supabase devolve erro', async () => {
    mockUpdateSelect.mockResolvedValue({ data: null, error: networkError });
    const { result, unmount } = await openApp();

    await act(async () => {
      await result.current.addBroPoints(100);
    });

    await waitFor(async () => expect(await getPendingStats()).toEqual({ [dbProfile.id]: ['bro_points'] }));
    expect(result.current.activeProfile?.bro_points).toBe(120);
    expect((await cachedProfile())?.bro_points).toBe(120);
    unmount();
  });

  it('marca como pendente quando a requisição lança exceção (sem rede)', async () => {
    mockUpdateSelect.mockRejectedValue(new TypeError('Network request failed'));
    const { result, unmount } = await openApp();

    await act(async () => {
      await result.current.addBroPoints(100);
    });

    await waitFor(async () => expect(await getPendingStats()).toEqual({ [dbProfile.id]: ['bro_points'] }));
    unmount();
  });

  it('não deixa pendência quando a gravação dá certo', async () => {
    const { result, unmount } = await openApp();

    await act(async () => {
      await result.current.addBroPoints(100);
    });

    await waitFor(() => expect(mockUpdateSelect).toHaveBeenCalled());
    expect(await getPendingStats()).toEqual({});
    unmount();
  });

  it('ao reabrir, mantém os pontos offline e reenvia o valor ao Supabase', async () => {
    // 1ª sessão: treino offline
    mockUpdateSelect.mockResolvedValue({ data: null, error: networkError });
    const first = await openApp();
    await act(async () => {
      await first.result.current.addBroPoints(100);
    });
    await waitFor(async () => expect(await getPendingStats()).not.toEqual({}));
    first.unmount();

    // 2ª sessão: com internet, o servidor ainda tem 20
    jest.clearAllMocks();
    mockUpdateSelect.mockResolvedValue(saved);
    const { result } = await openApp({ bro_points: 20 });

    expect(result.current.activeProfile?.bro_points).toBe(120);
    expect((await cachedProfile())?.bro_points).toBe(120);
    await waitFor(() => expect(mockUpdate).toHaveBeenCalledWith({ bro_points: 120 }));
    expect(mockEq).toHaveBeenCalledWith('id', dbProfile.id);
    await waitFor(async () => expect(await getPendingStats()).toEqual({}));
  });

  it('reenvia streak e data do treino offline junto com os pontos', async () => {
    await LocalStorageService.saveProfiles([
      { ...dbProfile, email: undefined, bro_points: 170, streak: 3, last_workout_date: '2026-11-02' },
    ]);
    await markPendingStats(dbProfile.id, ['bro_points', 'streak', 'last_workout_date']);

    const { result } = await openApp();

    expect(result.current.activeProfile).toMatchObject({
      bro_points: 170,
      streak: 3,
      last_workout_date: '2026-11-02',
    });
    await waitFor(() =>
      expect(mockUpdate).toHaveBeenCalledWith({ bro_points: 170, streak: 3, last_workout_date: '2026-11-02' })
    );
  });

  it('se o reenvio falhar de novo, mantém os valores locais e a pendência', async () => {
    await LocalStorageService.saveProfiles([{ ...dbProfile, email: undefined, bro_points: 120 }]);
    await markPendingStats(dbProfile.id, ['bro_points']);
    mockUpdateSelect.mockResolvedValue({ data: null, error: networkError });

    const { result } = await openApp();

    expect(result.current.activeProfile?.bro_points).toBe(120);
    await waitFor(() => expect(mockUpdate).toHaveBeenCalledWith({ bro_points: 120 }));
    expect(await getPendingStats()).toEqual({ [dbProfile.id]: ['bro_points'] });
    expect((await cachedProfile())?.bro_points).toBe(120);
  });

  it('reenviar não soma os pontos duas vezes', async () => {
    await LocalStorageService.saveProfiles([{ ...dbProfile, email: undefined, bro_points: 120 }]);
    await markPendingStats(dbProfile.id, ['bro_points']);

    const first = await openApp();
    await waitFor(async () => expect(await getPendingStats()).toEqual({}));
    first.unmount();

    // Servidor agora tem 120; reabrir de novo não reenvia nem altera nada
    jest.clearAllMocks();
    const { result } = await openApp({ bro_points: 120 });

    expect(result.current.activeProfile?.bro_points).toBe(120);
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it('sem pendências, o valor do servidor continua valendo', async () => {
    await LocalStorageService.saveProfiles([{ ...dbProfile, email: undefined, bro_points: 999 }]);

    const { result } = await openApp({ bro_points: 20 });

    expect(result.current.activeProfile?.bro_points).toBe(20);
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it('reenvio antigo que termina depois de uma falha nova não apaga a pendência nova', async () => {
    await LocalStorageService.saveProfiles([{ ...dbProfile, email: undefined, bro_points: 120 }]);
    await markPendingStats(dbProfile.id, ['bro_points']);

    // O reenvio do valor 120 (ao abrir o app) fica "na rede" até liberarmos
    let releaseResend: (v: unknown) => void = () => {};
    mockUpdateSelect.mockImplementationOnce(() => new Promise((resolve) => (releaseResend = resolve)));
    const { result, unmount } = await openApp({ bro_points: 20 });
    await waitFor(() => expect(mockUpdate).toHaveBeenCalledWith({ bro_points: 120 }));

    // Novo treino enquanto isso: a gravação de 170 falha
    mockUpdateSelect.mockResolvedValueOnce({ data: null, error: networkError });
    await act(async () => {
      await result.current.addBroPoints(50);
    });
    await waitFor(() => expect(mockUpdate).toHaveBeenLastCalledWith({ bro_points: 170 }));

    // Só agora o reenvio antigo (120) termina com sucesso
    await act(async () => {
      releaseResend(saved);
    });

    await waitFor(async () => expect(await getPendingStats()).toEqual({ [dbProfile.id]: ['bro_points'] }));
    expect((await cachedProfile())?.bro_points).toBe(170);
    unmount();
  });

  it('uma gravação bem-sucedida depois de uma falha limpa a pendência', async () => {
    mockUpdateSelect.mockResolvedValueOnce({ data: null, error: networkError });
    const { result, unmount } = await openApp();

    await act(async () => {
      await result.current.addBroPoints(100);
    });
    await waitFor(async () => expect(await getPendingStats()).not.toEqual({}));

    await act(async () => {
      await result.current.addBroPoints(50);
    });

    await waitFor(() => expect(mockUpdate).toHaveBeenLastCalledWith({ bro_points: 170 }));
    await waitFor(async () => expect(await getPendingStats()).toEqual({}));
    unmount();
  });

  it('mantém o streak ainda não enviado ao sair da conta e entrar de novo', async () => {
    mockUpdateSelect.mockResolvedValue({ data: null, error: networkError });
    const first = await openApp();
    await act(async () => {
      await first.result.current.incrementStreak();
    });
    await waitFor(async () => expect(await getPendingStats()).not.toEqual({}));
    const { supabase } = jest.requireMock('../../../shared/services/supabaseClient');
    supabase.auth.signOut = jest.fn().mockResolvedValue({ error: null });
    await act(async () => {
      await first.result.current.signOutAccount();
    });
    first.unmount();

    const { result, unmount } = await openApp();

    expect(result.current.activeProfile?.streak).toBe(1);
    unmount();
  });
});
