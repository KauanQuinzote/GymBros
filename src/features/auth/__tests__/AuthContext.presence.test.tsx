
/**
 * @jest-environment jsdom
 */
import React from 'react';
import { renderHook, act, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { supabase } from '../../../shared/services/supabaseClient';

const mockChannel = {
  on: jest.fn().mockReturnThis(),
  subscribe: jest.fn().mockImplementation((cb) => {
    if (cb) cb('SUBSCRIBED');
    return mockChannel;
  }),
  track: jest.fn().mockResolvedValue(undefined),
  untrack: jest.fn().mockResolvedValue(undefined),
  presenceState: jest.fn().mockReturnValue({}),
};

const mockProfile = {
  id: 'kauan-profile-id',
  name: 'Kauan Domingues',
  initials: 'KD',
  avatar_color: '#0A84FF',
  email: 'kauan@test.com',
  bro_points: 100,
  streak: 3,
};

jest.mock('../../../shared/services/supabaseClient', () => ({
  isSupabaseConfigured: true,
  supabase: {
    auth: {
      getSession: jest.fn().mockResolvedValue({
        data: { session: null },
        error: null,
      }),
      onAuthStateChange: jest.fn(() => ({
        data: {
          subscription: { unsubscribe: jest.fn() },
        },
      })),
      signInWithPassword: jest.fn().mockResolvedValue({
        data: {
          user: {
            id: 'auth-user-1',
            email: 'kauan@test.com',
            email_confirmed_at: '2026-11-29T10:00:00Z',
          },
        },
        error: null,
      }),
      signOut: jest.fn().mockResolvedValue({ error: null }),
      signUp: jest.fn(),
    },
    rpc: jest.fn().mockResolvedValue({
      data: 'kauan-profile-id',
      error: null,
    }),
    channel: jest.fn(() => mockChannel),
    removeChannel: jest.fn().mockResolvedValue(undefined),
    from: jest.fn(() => ({
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          single: jest.fn().mockResolvedValue({
            data: mockProfile,
            error: null,
          }),
        })),
      })),
    })),
    functions: {
      invoke: jest.fn().mockResolvedValue({
        data: { success: true },
        error: null,
      }),
  },
  },
}));

jest.mock('../../../shared/services/storage', () => ({
  DEFAULT_PROFILES: [],
  LocalStorageService: {
    getProfiles: jest.fn().mockResolvedValue([]),
    saveProfiles: jest.fn().mockResolvedValue(undefined),
  },
}));

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <AuthProvider>{children}</AuthProvider>
);

describe('AuthContext - Real-Time Presence', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    mockChannel.subscribe.mockImplementation((cb) => {
      if (cb) cb('SUBSCRIBED');
      return mockChannel;
    });
  });

  it('inicia com estado offline quando não existe perfil ativo', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.isPartnerOnline).toBe(false);
    expect(result.current.partnerStatus).toBe('OFFLINE');
    expect(result.current.activeProfile).toBeNull();
  });

  it('autentica por e-mail e inicia presença ONLINE', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    await act(async () => {
      await result.current.signInWithEmail(
        'kauan@test.com',
        'senha123'
      );
    });

    expect(result.current.activeProfile?.id).toBe('kauan-profile-id');

    await waitFor(() => {
      expect(supabase?.channel).toHaveBeenCalledWith('bro_presence');
    });

    await waitFor(() => {
      expect(supabase?.functions.invoke).toHaveBeenCalledWith(
        'presence-logger',
        {
          body: expect.objectContaining({
            user_id: 'kauan-profile-id',
            status: 'ONLINE',
          }),
        }
      );
    });
  });

  it('encerra a sessão e limpa o perfil ativo no logout', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    await act(async () => {
      await result.current.signInWithEmail(
        'kauan@test.com',
        'senha123'
      );
    });

    expect(result.current.activeProfile).not.toBeNull();

    await act(async () => {
      await result.current.signOutAccount();
    });

    expect(supabase?.auth.signOut).toHaveBeenCalled();
    expect(result.current.activeProfile).toBeNull();
  });
});
jest.mock('../services/persistProfileStats', () => ({
  persistProfileStats: jest.fn().mockResolvedValue(true),
}));

jest.mock('../services/pendingProfileStats', () => ({
  clearPendingStats: jest.fn().mockResolvedValue(undefined),
  getPendingStats: jest.fn().mockResolvedValue({}),
  markPendingStats: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../../../shared/utils/localDate', () => ({
  toLocalDateString: jest.fn(() => '2026-12-01'),
}));

jest.mock('../domain/computeNextStreak', () => ({
  computeNextStreak: jest.fn(),
}));