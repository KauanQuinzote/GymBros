
/**
 * @jest-environment jsdom
 */
import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { supabase } from '../../../shared/services/supabaseClient';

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
          subscription: {
            unsubscribe: jest.fn(),
          },
        },
      })),
      signInWithPassword: jest.fn(),
      signUp: jest.fn(),
      signOut: jest.fn().mockResolvedValue({
        error: null,
      }),
    },
    from: jest.fn(),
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

describe('AuthContext - autenticação por e-mail e senha', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    jest.mocked(supabase!.auth.getSession).mockResolvedValue({
      data: { session: null },
      error: null,
    } as any);

    jest.mocked(supabase!.auth.signUp).mockResolvedValue({
      data: {
        user: {
          id: 'user-1',
          email: 'ana@example.com',
        },
        session: null,
      },
      error: null,
    } as any);

    jest.mocked(supabase!.auth.signOut).mockResolvedValue({
      error: null,
    } as any);
  });

  it('inicia sem perfil ativo quando não existe sessão autenticada', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.authUserId).toBeNull();
    expect(result.current.activeProfile).toBeNull();
    expect(result.current.profiles).toEqual([]);
  });

  it('cria conta enviando nome, iniciais e cor ao Supabase Auth', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    await act(async () => {
      await result.current.signUpWithEmail({
        name: 'Ana Silva',
        email: 'ANA@EXAMPLE.COM',
        password: 'senha123',
        initials: 'AS',
        avatar_color: '#30D158',
      });
    });

    expect(supabase!.auth.signUp).toHaveBeenCalledWith({
      email: 'ana@example.com',
      password: 'senha123',
      options: {
        data: {
          name: 'Ana Silva',
          initials: 'AS',
          avatar_color: '#30D158',
        },
      },
    });
  });

  it('não permite cadastro sem nome', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    await act(async () => {
      await expect(
        result.current.signUpWithEmail({
          name: '',
          email: 'ana@example.com',
          password: 'senha123',
          initials: 'AS',
          avatar_color: '#0A84FF',
        })
      ).rejects.toThrow('Informe seu nome.');
    });

    expect(supabase!.auth.signUp).not.toHaveBeenCalled();
  });

  it('não permite senha com menos de seis caracteres', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    await act(async () => {
      await expect(
        result.current.signUpWithEmail({
          name: 'Ana Silva',
          email: 'ana@example.com',
          password: '123',
          initials: 'AS',
          avatar_color: '#0A84FF',
        })
      ).rejects.toThrow('A senha deve ter pelo menos 6 caracteres.');
    });

    expect(supabase!.auth.signUp).not.toHaveBeenCalled();
  });

  it('não permite cores fora das seis opções oficiais', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    await act(async () => {
      await expect(
        result.current.signUpWithEmail({
          name: 'Ana Silva',
          email: 'ana@example.com',
          password: 'senha123',
          initials: 'AS',
          avatar_color: '#FFFFFF',
        })
      ).rejects.toThrow('Selecione uma cor válida para seu perfil.');
    });

    expect(supabase!.auth.signUp).not.toHaveBeenCalled();
  });

  it('propaga erros retornados pelo Supabase durante o cadastro', async () => {
    jest.mocked(supabase!.auth.signUp).mockResolvedValue({
      data: { user: null, session: null },
      error: { message: 'Email already registered' },
    } as any);

    const { result } = renderHook(() => useAuth(), { wrapper });

    await act(async () => {
      await expect(
        result.current.signUpWithEmail({
          name: 'Ana Silva',
          email: 'ana@example.com',
          password: 'senha123',
          initials: 'AS',
          avatar_color: '#0A84FF',
        })
      ).rejects.toEqual({
        message: 'Email already registered',
      });
    });
  });

  it('realiza logout e limpa o estado da autenticação', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    await act(async () => {
      await result.current.signOutAccount();
    });

    expect(supabase!.auth.signOut).toHaveBeenCalled();
    expect(result.current.activeProfile).toBeNull();
    expect(result.current.profiles).toEqual([]);
    expect(result.current.authUserId).toBeNull();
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