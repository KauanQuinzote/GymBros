/**
 * @jest-environment jsdom
 */
import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from './App';
import { AchievementService } from './src/features/gamification/services/AchievementService';
import { CelebrationGate } from './src/features/gamification/services/CelebrationGate';

// Fluxo real (WorkoutProvider, tela de treino, conquistas e armazenamento); só o entorno é mockado.
jest.mock('./global.css', () => ({}));
jest.mock('./src/shared/utils/iconInterop', () => ({}));
jest.mock('./src/features/auth/context/AuthContext', () => {
  const value = {
    activeProfile: { id: 'bro-1', name: 'JM', initials: 'JM', avatar_color: '#0A84FF', bro_points: 0, streak: 0 },
    partnerProfile: null,
    profiles: [],
    onlineBros: [],
    addBroPoints: jest.fn().mockResolvedValue(undefined),
    incrementStreak: jest.fn().mockResolvedValue(undefined),
    trackPresenceStatus: jest.fn().mockResolvedValue(undefined),
  };
  return { useAuth: () => value };
});
jest.mock('./src/features/auth', () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
  useAuth: () => jest.requireMock('./src/features/auth/context/AuthContext').useAuth(),
  ProfileSelectScreen: () => null,
  PasswordRecoveryGate: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('./src/shared/services/supabaseClient', () => ({ isSupabaseConfigured: false, supabase: null }));
jest.mock('./src/shared/services/notifications', () => ({ NotificationService: { init: jest.fn().mockResolvedValue(true) } }));
jest.mock('./src/shared/components/NotificationPermissionGate', () => ({ NotificationPermissionGate: () => null }));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaProvider: ({ children }: { children: React.ReactNode }) => children,
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('./src/features/workout/services/restTimerFeedback', () => ({
  RestTimerFeedbackService: { playCompletionFeedback: jest.fn().mockResolvedValue(undefined) },
}));
jest.mock('./src/features/communities', () => ({
  CommunityProvider: ({ children }: { children: React.ReactNode }) => children,
  useCommunity: () => ({ memberIds: null }),
  scopeToCommunity: (list: unknown[]) => list,
}));
jest.mock('./src/features/chilling', () => ({
  ChillingProvider: ({ children }: { children: React.ReactNode }) => children,
  ChillingScreen: () => null,
  NudgeModal: () => null,
}));
jest.mock('./src/features/dashboard', () => ({ HomeScreen: () => <p>Tela inicial</p>, DashboardScreen: () => null }));
jest.mock('./src/features/history', () => ({ HistoryScreen: () => null }));

describe('App - celebração de conquistas ao concluir o treino', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    AchievementService.resetForTests();
    CelebrationGate.resetForTests();
  });

  it('mostra o resumo do treino e, ao fechar, a celebração', async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole('tab', { name: 'Treinos' }));
    await act(async () => { fireEvent.click(await screen.findByText('Treino livre')); });
    await act(async () => { fireEvent.click(await screen.findByText('Concluir série')); });

    await act(async () => { fireEvent.click(await screen.findByText('Finalizar')); });

    expect(await screen.findByText('Treino Concluído')).toBeTruthy();
    expect(screen.getByText('1 nova conquista')).toBeTruthy();
    expect(screen.queryByText('Conquista desbloqueada')).toBeNull();

    fireEvent.click(screen.getByText('Concluir & Salvar'));

    await waitFor(() => expect(screen.getByText('Conquista desbloqueada')).toBeTruthy());
    expect(screen.getByText('Primeiro Treino')).toBeTruthy();
    expect(screen.queryByText('Treino Concluído')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(screen.queryByText('Conquista desbloqueada')).toBeNull();
    expect(screen.getByText('Tela inicial')).toBeTruthy();
  });
});
