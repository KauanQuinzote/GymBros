/**
 * @jest-environment jsdom
 */
// Fuso fixo do Brasil: o "dia" em UTC vira às 21h no horário local (issue #41)
const originalTZ = process.env.TZ;
process.env.TZ = 'America/Sao_Paulo';

import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from '../context/AuthContext';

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
    from: jest.fn(() => ({ select: mockSelect, update: mockUpdate })),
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
  last_workout_date: '2026-10-31',
};

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <AuthProvider>{children}</AuthProvider>
);

// Só o relógio é falso; timers reais para o waitFor do testing-library
const setNow = (iso: string) =>
  jest
    .useFakeTimers({
      doNotFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'setImmediate', 'clearImmediate', 'queueMicrotask', 'nextTick'],
    })
    .setSystemTime(new Date(iso));

const renderLoggedIn = async () => {
  mockSelect.mockResolvedValue({ data: [dbProfile], error: null });
  const hook = renderHook(() => useAuth(), { wrapper });
  await waitFor(() => expect(hook.result.current.isLoading).toBe(false));
  act(() => {
    hook.result.current.loginWithPin(dbProfile.id, dbProfile.pin_code);
  });
  return hook;
};

describe('AuthContext - data local do streak (issue #41)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUpdateSelect.mockResolvedValue({ data: [{ id: dbProfile.id }], error: null });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  // process.env é compartilhado pelo worker do Jest: não vazar o fuso para outros arquivos
  afterAll(() => {
    process.env.TZ = originalTZ;
  });

  it('grava a data local quando o treino termina depois das 21h', async () => {
    setNow('2026-11-02T01:30:00Z'); // 22:30 de 01/11 em São Paulo
    const { result } = await renderLoggedIn();

    await act(async () => {
      await result.current.incrementStreak();
    });

    expect(result.current.activeProfile?.last_workout_date).toBe('2026-11-01');
    expect(mockUpdate).toHaveBeenCalledWith({ streak: 3, last_workout_date: '2026-11-01' });
  });

  it('conta o streak uma única vez para dois treinos no mesmo dia local (20h e 22h30)', async () => {
    setNow('2026-11-01T23:00:00Z'); // 20:00 de 01/11 em São Paulo
    const { result } = await renderLoggedIn();

    await act(async () => {
      await result.current.incrementStreak();
    });
    expect(result.current.activeProfile?.streak).toBe(3);

    setNow('2026-11-02T01:30:00Z'); // 22:30 do mesmo dia local
    await act(async () => {
      await result.current.incrementStreak();
    });

    expect(result.current.activeProfile?.streak).toBe(3);
    expect(mockUpdate).toHaveBeenCalledTimes(1);
  });
});
