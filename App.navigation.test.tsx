
/**
 * @jest-environment jsdom
 */
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import App from './App';

jest.mock('./global.css', () => ({}));
jest.mock('./src/shared/utils/iconInterop', () => ({}));

jest.mock('./src/features/auth', () => {
  const React = require('react');

  return {
    AuthProvider: ({ children }: { children: React.ReactNode }) => children,

    useAuth: () => ({
      activeProfile: {
        id: 'profile-1',
        name: 'Ana Silva',
        initials: 'AS',
        avatar_color: '#0A84FF',
        bro_points: 20,
        streak: 2,
      },
      authUserId: 'auth-user-1',
      profiles: [],
      partnerProfile: null,
      isPartnerOnline: false,
      partnerStatus: 'OFFLINE',
      onlineBros: [],
      isLoading: false,
    }),

    ProfileSelectScreen: () => null,
    PasswordRecoveryGate: ({ children }: { children: React.ReactNode }) => children,
  };
});

jest.mock('./src/shared/services/supabaseClient', () => ({
  isSupabaseConfigured: false,
  supabase: null,
}));

jest.mock('./src/shared/services/storage', () => ({
  DEFAULT_PROFILES: [],
  LocalStorageService: {
    getProfiles: jest.fn().mockResolvedValue([]),
    saveProfiles: jest.fn().mockResolvedValue(undefined),
    getRoutines: jest.fn().mockResolvedValue([]),
  },
}));

jest.mock('./src/shared/services/notifications', () => ({
  NotificationService: {
    init: jest.fn().mockResolvedValue(true),
  },
}));

jest.mock('./src/shared/components/NotificationPermissionGate', () => ({
  NotificationPermissionGate: () => null,
}));

jest.mock('react-native-safe-area-context', () => {
  const React = require('react');

  const SafeAreaProvider = ({
    children,
  }: {
    children: React.ReactNode;
  }) => children;

  const SafeAreaView = ({
    children,
  }: {
    children: React.ReactNode;
  }) => React.createElement('div', null, children);

  return {
    SafeAreaProvider,
    SafeAreaView,
  };
});

jest.mock('./src/features/communities', () => ({
  CommunityProvider: ({
    children,
  }: {
    children: React.ReactNode;
  }) => children,
}));

jest.mock('./src/features/workout', () => {
  const React = require('react');

  const WorkoutContext = React.createContext({
    activeSession: null,
    isSessionMinimized: false,
  });

  return {
    WorkoutProvider: ({
      children,
    }: {
      children: React.ReactNode;
    }) =>
      React.createElement(
        WorkoutContext.Provider,
        {
          value: {
            activeSession: null,
            isSessionMinimized: false,
          },
        },
        children
      ),

    useWorkout: () => React.useContext(WorkoutContext),

    ActiveWorkoutScreen: () => null,

    WorkoutsScreen: ({
      onStartWorkout,
    }: {
      onStartWorkout: () => void;
    }) =>
      React.createElement(
        'div',
        null,
        React.createElement('h1', null, 'Tela de treinos'),
        React.createElement(
          'button',
          { onClick: onStartWorkout },
          'Começar treino'
        )
      ),
  };
});

jest.mock('./src/features/dashboard', () => {
  const React = require('react');

  return {
    HomeScreen: ({
      onNavigateToWorkout,
      onNavigateToHistory,
      onNavigateToChilling,
    }: {
      onNavigateToWorkout: () => void;
      onNavigateToHistory: () => void;
      onNavigateToChilling: () => void;
    }) =>
      React.createElement(
        'div',
        null,
        React.createElement('h1', null, 'Home principal'),

        React.createElement(
          'button',
          { onClick: onNavigateToWorkout },
          'Atalho: Treinos'
        ),

        React.createElement(
          'button',
          { onClick: onNavigateToHistory },
          'Atalho: Histórico'
        ),

        React.createElement(
          'button',
          { onClick: onNavigateToChilling },
          'Atalho: Chilling'
        )
      ),
    DashboardScreen: ({ onNavigateToWorkout }: { onNavigateToWorkout?: () => void }) =>
      React.createElement(
        'div',
        null,
        React.createElement('h1', null, 'Tela de evolução'),
        React.createElement('button', { onClick: onNavigateToWorkout }, 'Atalho Evolução: Treinos')
      ),
  };
});

jest.mock('./src/features/history', () => ({
  HistoryScreen: () =>
    React.createElement('h1', null, 'Histórico e conquistas'),
}));

jest.mock('./src/features/chilling', () => ({
  ChillingProvider: ({
    children,
  }: {
    children: React.ReactNode;
  }) => children,

  ChillingScreen: () =>
    React.createElement('h1', null, 'Tela Chilling'),

  NudgeModal: () => null,
}));

jest.mock('lucide-react-native', () => {
  const Icon = () => null;
  return new Proxy(
    { __esModule: true },
    {
      get: (target, prop) =>
        prop in target
          ? target[prop as keyof typeof target]
          : Icon,
    }
  );
});

describe('App - navegação depois da autenticação', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('abre a Home quando existe um perfil autenticado', () => {
    render(<App />);

    expect(screen.getByText('Home principal')).toBeTruthy();
  });

  it('navega da Home para Treinos pelo atalho', () => {
    render(<App />);

    fireEvent.click(screen.getByText('Atalho: Treinos'));

    expect(screen.getByText('Tela de treinos')).toBeTruthy();
  });

  it('navega pelas quatro abas principais', async () => {
    render(<App />);

    fireEvent.click(screen.getByText('Treinos'));
    expect(screen.getByText('Tela de treinos')).toBeTruthy();

    fireEvent.click(screen.getByText('Evolução'));
    expect(await screen.findByText('Tela de evolução')).toBeTruthy();
    fireEvent.click(screen.getByText('Atalho Evolução: Treinos'));
    expect(await screen.findByText('Tela de treinos')).toBeTruthy();

    fireEvent.click(screen.getByText('Home'));
    fireEvent.click(screen.getByText('Chilling'));
    expect(screen.getByText('Tela Chilling')).toBeTruthy();

    fireEvent.click(screen.getByText('Conquistas'));
    expect(
      screen.getByText('Histórico e conquistas')
    ).toBeTruthy();

    fireEvent.click(screen.getByText('Home'));
    expect(screen.getByText('Home principal')).toBeTruthy();
  });

  it('navega para Histórico pelo atalho da Home', () => {
    render(<App />);

    fireEvent.click(screen.getByText('Atalho: Histórico'));

    expect(
      screen.getByText('Histórico e conquistas')
    ).toBeTruthy();
  });

  it('navega para Chilling pelo atalho da Home', () => {
    render(<App />);

    fireEvent.click(screen.getByText('Atalho: Chilling'));

    expect(screen.getByText('Tela Chilling')).toBeTruthy();
  });

  it('retorna para Home depois de navegar entre as telas', () => {
    render(<App />);

    fireEvent.click(screen.getByText('Treinos'));
    fireEvent.click(screen.getByText('Home'));

    expect(screen.getByText('Home principal')).toBeTruthy();
  });
});
