/**
 * @jest-environment jsdom
 */
import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { LocalStorageService } from '../../../shared/services/storage';
import { BroProfile } from '../../../shared/types';
import { toLocalDateString } from '../../../shared/utils/localDate';

// Supabase configurado: os pontos e o streak precisam ser persistidos em `profiles`
// update(...).eq(...).select('id') -> { data, error }
const mockUpdateSelect = jest.fn();
const mockEq = jest.fn(() => ({ select: mockUpdateSelect }));
const mockUpdate = jest.fn(() => ({ eq: mockEq }));
const mockSelect = jest.fn();
const mockInsertSingle = jest.fn();
const mockInsert = jest.fn(() => ({ select: () => ({ single: mockInsertSingle }) }));

const mockChannel: any = {
  on: jest.fn(() => mockChannel),
  subscribe: jest.fn(() => mockChannel),
  track: jest.fn().mockResolvedValue(undefined),
  untrack: jest.fn(),
};

jest.mock('../../../shared/services/supabaseClient', () => ({
  isSupabaseConfigured: true,
  supabase: {
    from: jest.fn(() => ({ select: mockSelect, update: mockUpdate, insert: mockInsert })),
    channel: jest.fn(() => mockChannel),
    removeChannel: jest.fn(),
  },
}));

jest.mock('../../../shared/services/storage', () => ({
  DEFAULT_PROFILES: [],
  LocalStorageService: {
    getProfiles: jest.fn().mockResolvedValue([]),
    saveProfiles: jest.fn().mockResolvedValue(undefined),
  },
}));

const dbProfile = {
  id: 'profile-1',
  name: 'Ana Silva',
  initials: 'AS',
  avatar_color: '#0A84FF',
  pin_code: '1234',
  email: null,
  bro_points: 20,
  streak: 2,
  // Ontem pelo calendário local (não "agora - 24h", que erra em dia de horário de verão):
  // o próximo treino continua a sequência (regra da issue #43)
  last_workout_date: (() => {
    const now = new Date();
    return toLocalDateString(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
  })(),
};

const today = toLocalDateString();

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <AuthProvider>{children}</AuthProvider>
);

const renderLoggedIn = async (profileOverrides: Partial<typeof dbProfile> = {}) => {
  mockSelect.mockResolvedValue({ data: [{ ...dbProfile, ...profileOverrides }], error: null });
  const hook = renderHook(() => useAuth(), { wrapper });
  await waitFor(() => expect(hook.result.current.isLoading).toBe(false));
  act(() => {
    hook.result.current.loginWithPin(dbProfile.id, dbProfile.pin_code);
  });
  return hook;
};

describe('AuthContext - persistência de pontos e streak no Supabase', () => {
  let warnSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    mockUpdateSelect.mockResolvedValue({ data: [{ id: dbProfile.id }], error: null });
    warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    warnSpy.mockRestore();
  });

  it('persiste o novo total de bro_points em profiles ao creditar pontos', async () => {
    const { result } = await renderLoggedIn();

    await act(async () => {
      await result.current.addBroPoints(150);
    });

    expect(mockUpdate).toHaveBeenCalledWith({ bro_points: 170 });
    expect(mockEq).toHaveBeenCalledWith('id', dbProfile.id);
    expect(result.current.activeProfile?.bro_points).toBe(170);
  });

  it('persiste streak e last_workout_date ao incrementar o streak', async () => {
    const { result } = await renderLoggedIn();

    await act(async () => {
      await result.current.incrementStreak();
    });

    expect(mockUpdate).toHaveBeenCalledWith({ streak: 3, last_workout_date: today });
    expect(mockEq).toHaveBeenCalledWith('id', dbProfile.id);
    expect(result.current.activeProfile?.streak).toBe(3);
  });

  it('não atualiza o Supabase quando o streak de hoje já foi contado', async () => {
    const { result } = await renderLoggedIn({ last_workout_date: today });

    await act(async () => {
      await result.current.incrementStreak();
    });

    expect(mockUpdate).not.toHaveBeenCalled();
    expect(result.current.activeProfile?.streak).toBe(2);
  });

  it('mantém os pontos locais quando o update no Supabase falha', async () => {
    mockUpdateSelect.mockResolvedValue({ data: null, error: { message: 'network down' } });
    const { result } = await renderLoggedIn();

    await act(async () => {
      await result.current.addBroPoints(100);
    });

    expect(result.current.activeProfile?.bro_points).toBe(120);
    expect(LocalStorageService.saveProfiles).toHaveBeenLastCalledWith(result.current.profiles);
    expect(warnSpy).toHaveBeenCalled();
  });

  it('mantém os pontos na tela quando addBroPoints e incrementStreak rodam em sequência (fluxo do finishWorkout)', async () => {
    const { result } = await renderLoggedIn();
    // Mesma referência para as duas chamadas, como o finishWorkout faz dentro de um único render
    const { addBroPoints, incrementStreak } = result.current;

    await act(async () => {
      await addBroPoints(150);
      await incrementStreak();
    });

    expect(result.current.activeProfile).toEqual(
      expect.objectContaining({ bro_points: 170, streak: 3, last_workout_date: today })
    );
    expect(result.current.profiles[0]).toEqual(
      expect.objectContaining({ bro_points: 170, streak: 3 })
    );
    expect(LocalStorageService.saveProfiles).toHaveBeenLastCalledWith([
      expect.objectContaining({ bro_points: 170, streak: 3 }),
    ]);
  });

  it('avisa quando o update não encontra o perfil no Supabase (0 linhas afetadas)', async () => {
    mockUpdateSelect.mockResolvedValue({ data: [], error: null });
    const { result } = await renderLoggedIn();

    await act(async () => {
      await result.current.addBroPoints(5);
    });

    expect(result.current.activeProfile?.bro_points).toBe(25);
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('nenhum perfil'),
      dbProfile.id
    );
  });

  it('não espera a rede para devolver o controle ao finalizar o treino', async () => {
    let resolveUpdate: (v: unknown) => void = () => {};
    mockUpdateSelect.mockReturnValue(new Promise((r) => { resolveUpdate = r; }));
    const { result } = await renderLoggedIn();

    let finished = false;
    await act(async () => {
      await result.current.addBroPoints(10);
      finished = true;
    });

    // addBroPoints terminou mesmo com o update ainda pendente
    expect(finished).toBe(true);
    expect(result.current.activeProfile?.bro_points).toBe(30);
    expect(mockUpdate).toHaveBeenCalledWith({ bro_points: 30 });
    await act(async () => resolveUpdate({ data: [{ id: dbProfile.id }], error: null }));
  });

  it('não perde pontos ao cadastrar um perfil logo depois de creditar pontos', async () => {
    // O insert devolve a linha com o mesmo id gerado no cliente
    mockInsert.mockImplementation(((rows: any[]) => ({
      select: () => ({
        single: () => Promise.resolve({ data: { ...rows[0], last_workout_date: null }, error: null }),
      }),
    })) as any);
    const { result } = await renderLoggedIn();
    const { addBroPoints, registerProfile } = result.current;

    await act(async () => {
      await addBroPoints(150);
      await registerProfile({ name: 'Bruno Costa', initials: 'BC', avatar_color: '#30D158', pin_code: '5678' });
    });

    expect(result.current.profiles).toEqual([
      expect.objectContaining({ id: dbProfile.id, bro_points: 170 }),
      expect.objectContaining({ name: 'Bruno Costa', bro_points: 0 }),
    ]);
  });

  it('não propaga exceção quando o cliente Supabase lança erro', async () => {
    mockUpdateSelect.mockRejectedValue(new Error('fetch failed'));
    const { result } = await renderLoggedIn();

    // Se a exceção vazasse, o await abaixo rejeitaria e o teste falharia
    await act(async () => {
      await result.current.addBroPoints(10);
    });

    expect(result.current.activeProfile?.bro_points).toBe(30);
    expect(warnSpy).toHaveBeenCalled();
  });
});
