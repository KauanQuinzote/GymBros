/**
 * @jest-environment jsdom
 */
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { NeonBroPresenceWidget } from '../NeonBroPresenceWidget';
import { useAuth, BroPresenceState } from '../../../auth/context/AuthContext';
import { useWorkout } from '../../../workout/context/WorkoutContext';
import { useCommunity } from '../../../communities';

jest.mock('../../../auth/context/AuthContext');
jest.mock('../../../workout/context/WorkoutContext', () => ({
  useWorkout: jest.fn(),
}));
jest.mock('../../../communities', () => ({
  useCommunity: jest.fn(),
}));
jest.mock('lucide-react-native', () => ({
  Activity: () => null,
  Minus: () => null,
  Check: () => null,
  Dumbbell: () => null,
  UserCheck: () => null,
  Zap: () => null,
  Wifi: () => null,
  Users: () => null,
  X: () => null,
  Flame: () => null,
}));

const mockedUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;
const mockedUseWorkout = useWorkout as jest.MockedFunction<typeof useWorkout>;
const mockedUseCommunity = useCommunity as jest.MockedFunction<typeof useCommunity>;

const selectCommunity = jest.fn().mockResolvedValue(undefined);
/** Comunidades por nome -> ids dos membros; a primeira da lista `active` é a ativa. */
const communityContext = (groups: Record<string, string[]>, active = Object.keys(groups)[0]) => {
  const communities = Object.keys(groups).map((name) => ({ id: name, name }));
  return {
    communities,
    activeCommunity: communities.find((item) => item.name === active),
    membersByCommunity: Object.fromEntries(
      Object.entries(groups).map(([name, ids]) => [name, ids.map((user_id) => ({ user_id }))])
    ),
    selectCommunity,
  } as any;
};

describe('NeonBroPresenceWidget (Stories Inline Community Presence)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedUseCommunity.mockReturnValue(communityContext({ 'Bros da UNIFESP': ['user-1', 'bro-2', 'bro-3'] }));
    mockedUseWorkout.mockReturnValue({
      activeSession: null,
      partnerActiveSession: null,
      routines: [],
      startWorkout: jest.fn(),
      finishWorkout: jest.fn(),
      cancelWorkout: jest.fn(),
      logExerciseSet: jest.fn(),
    } as any);
  });

  it('should render other community bros with respective status badges and exclude current logged in user', () => {
    const mockProfiles = [
      { id: 'user-1', name: 'Kauan Quinzote', initials: 'KQ', avatar_color: '#00F0FF', bro_points: 100, streak: 3 },
      { id: 'bro-2', name: 'Lucas Bro', initials: 'LB', avatar_color: '#0A84FF', bro_points: 50, streak: 1 },
      { id: 'bro-3', name: 'Matheus Fit', initials: 'MF', avatar_color: '#00FF66', bro_points: 200, streak: 5 },
    ];

    const mockOnlineBros: BroPresenceState[] = [
      {
        user_id: 'bro-2',
        user_name: 'Lucas Bro',
        initials: 'LB',
        avatar_color: '#0A84FF',
        status: 'ONLINE',
        updated_at: new Date().toISOString(),
      },
      {
        user_id: 'bro-3',
        user_name: 'Matheus Fit',
        initials: 'MF',
        avatar_color: '#00FF66',
        status: 'TRAINING',
        routine_name: 'Leg Day Monstro',
        current_exercise: 'Agachamento Livre',
        current_weight_kg: 140,
        current_set: 3,
        updated_at: new Date().toISOString(),
      },
    ];

    mockedUseAuth.mockReturnValue({
      activeProfile: mockProfiles[0],
      partnerProfile: null,
      profiles: mockProfiles,
      isPartnerOnline: false,
      partnerStatus: 'OFFLINE',
      onlineBros: mockOnlineBros,
      logout: jest.fn(),
      addBroPoints: jest.fn(),
      incrementStreak: jest.fn(),
      loadProfiles: jest.fn(),
      refreshProfiles: jest.fn().mockResolvedValue(undefined),
      trackPresenceStatus: jest.fn(),
      authUserId: null,
      signInWithEmail: jest.fn().mockResolvedValue(undefined),
      signUpWithEmail: jest.fn().mockResolvedValue(undefined),
      signOutAccount: jest.fn().mockResolvedValue(undefined),
      setPresenceScopes: jest.fn(),
      isLoading: false,
    });

    render(<NeonBroPresenceWidget />);

    expect(screen.getByText('Bros da UNIFESP')).toBeTruthy();
    expect(screen.getByText(/Monstro\(s\)/i)).toBeTruthy();

    // Verifica que o prÃ³prio usuÃ¡rio NÃƒO aparece no carrossel de outros bros
    expect(screen.queryByText('Kauan')).toBeNull();

    // Verifica que os outros membros aparecem no widget
    expect(screen.getByText('Lucas')).toBeTruthy();
    expect(screen.getByText('Matheus')).toBeTruthy();

    // Verifica os badges
    expect(screen.getAllByText('ON').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('TREINANDO')).toBeTruthy();
  });

  it('should open telemetry modal with full workout details when clicking a training bro avatar', () => {
    const mockProfiles = [
      { id: 'user-1', name: 'Kauan Quinzote', initials: 'KQ', avatar_color: '#00F0FF', bro_points: 100, streak: 3 },
      { id: 'bro-3', name: 'Matheus Fit', initials: 'MF', avatar_color: '#00FF66', bro_points: 200, streak: 5 },
    ];

    const mockTrainingBro: BroPresenceState = {
      user_id: 'bro-3',
      user_name: 'Matheus Fit',
      initials: 'MF',
      avatar_color: '#00FF66',
      status: 'TRAINING',
      routine_name: 'Leg Day Monstro',
      current_exercise: 'Agachamento Livre',
      current_weight_kg: 140,
      current_set: 3,
      updated_at: new Date().toISOString(),
    };

    mockedUseAuth.mockReturnValue({
      activeProfile: mockProfiles[0],
      partnerProfile: null,
      profiles: mockProfiles,
      isPartnerOnline: true,
      partnerStatus: 'TRAINING',
      onlineBros: [mockTrainingBro],
      logout: jest.fn(),
      addBroPoints: jest.fn(),
      incrementStreak: jest.fn(),
      loadProfiles: jest.fn(),
      refreshProfiles: jest.fn().mockResolvedValue(undefined),
      trackPresenceStatus: jest.fn(),
      authUserId: null,
      signInWithEmail: jest.fn().mockResolvedValue(undefined),
      signUpWithEmail: jest.fn().mockResolvedValue(undefined),
      signOutAccount: jest.fn().mockResolvedValue(undefined),
      setPresenceScopes: jest.fn(),
      isLoading: false,
    });

    render(<NeonBroPresenceWidget />);

    // Clica no avatar do Matheus
    const matheusAvatar = screen.getByText('Matheus');
    fireEvent.click(matheusAvatar);

    // O modal deve exibir a telemetria do treino
    expect(screen.getByText('Treinando Agora')).toBeTruthy();
    expect(screen.getByText(/Leg Day Monstro/i)).toBeTruthy();
    expect(screen.getByText(/Agachamento Livre/i)).toBeTruthy();
    expect(screen.getByText(/140 kg/i)).toBeTruthy();
  });

  it('should not render profiles that are not members of the active community', () => {
    const mockProfiles = [
      { id: 'user-1', name: 'Kauan Quinzote', initials: 'KQ', avatar_color: '#00F0FF', bro_points: 100, streak: 3 },
      { id: 'bro-2', name: 'Lucas Bro', initials: 'LB', avatar_color: '#0A84FF',  bro_points: 50, streak: 1 },
      { id: 'outsider', name: 'Pedro Fora', initials: 'PF', avatar_color: '#00FF66', bro_points: 10, streak: 0 },
    ];
    mockedUseCommunity.mockReturnValue(communityContext({ Bros: ['user-1', 'bro-2'] }));
    mockedUseAuth.mockReturnValue({
      activeProfile: mockProfiles[0],
      partnerProfile: null,
      profiles: mockProfiles,
      isPartnerOnline: false,
      partnerStatus: 'OFFLINE',
      onlineBros: [],
    } as any);

    render(<NeonBroPresenceWidget />);

    fireEvent.click(screen.getByText('Outros (1)'));
    expect(screen.getByText('Lucas')).toBeTruthy();
    expect(screen.queryByText('Pedro')).toBeNull();
  });

  it('empilha os offline em "Outros", limita os discos e abre/recolhe ao tocar', () => {
    const offline = Array.from({ length: 6 }, (_, i) => ({
      id: `off-${i}`, name: `Off${i} Bro`, initials: `O${i}`, avatar_color: '#0A84FF', bro_points: 0, streak: 0,
    }));
    const on = { id: 'on', name: 'Lucas Bro', initials: 'LB', avatar_color: '#0A84FF', bro_points: 0, streak: 0 };
    mockedUseCommunity.mockReturnValue(communityContext({ Bros: ['on', ...offline.map((p) => p.id)] }));
    mockedUseAuth.mockReturnValue({
      activeProfile: { id: 'user-1' }, partnerProfile: null, profiles: [...offline, on],
      isPartnerOnline: false, partnerStatus: 'OFFLINE',
      onlineBros: [{ user_id: 'on', user_name: 'Lucas Bro', initials: 'LB', status: 'ONLINE', updated_at: '' }],
    } as any);
    render(<NeonBroPresenceWidget />);

    expect(screen.getByText('Lucas')).toBeTruthy();
    expect(screen.queryByText('Off0')).toBeNull();
    expect(screen.getAllByTestId('offline-disc')).toHaveLength(4);
    expect(screen.getByText('+2')).toBeTruthy();

    fireEvent.click(screen.getByText('Outros (6)'));
    expect(screen.getByText('Off5')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Recolher outros bros'));
    expect(screen.queryByText('Off5')).toBeNull();
  });

  describe('várias comunidades', () => {
    const bro = (id: string, name: string) => ({ id, name, initials: name[0], avatar_color: '#0A84FF', bro_points: 0, streak: 0 });
    const online = (id: string, name: string) => ({ user_id: id, user_name: name, initials: name[0], status: 'ONLINE', updated_at: '' });
    const renderGroups = (onNavigate = jest.fn()) => {
      mockedUseCommunity.mockReturnValue(
        communityContext({ Alpha: ['me', 'ana'], Beta: ['me', 'ana', 'bia'], Sozinho: ['me'] }, 'Beta')
      );
      mockedUseAuth.mockReturnValue({
        activeProfile: { id: 'me' }, partnerProfile: null, isPartnerOnline: false, partnerStatus: 'OFFLINE',
        profiles: [bro('me', 'Eu'), bro('ana', 'Ana'), bro('bia', 'Bia')],
        onlineBros: [online('ana', 'Ana'), online('bia', 'Bia')],
      } as any);
      render(<NeonBroPresenceWidget onNavigateToChilling={onNavigate} />);
      return onNavigate;
    };

    it('mostra um bloco por comunidade, em ordem fixa, cada um com seus membros', () => {
      renderGroups();
      const cards = screen.getAllByTestId('community-presence-card').map((c) => c.textContent);
      expect(cards).toHaveLength(3);
      expect(cards[2]).toContain('Só você por aqui ainda.');
      expect(cards[0]).toContain('Alpha');
      expect(cards[0]).not.toContain('Bia');
      expect(cards[1]).toContain('Beta');
      expect(cards[1]).toContain('Bia');
    });

    it('com uma única comunidade e sem outros membros não mostra bloco', () => {
      mockedUseCommunity.mockReturnValue(communityContext({ Sozinho: ['me'] }));
      mockedUseAuth.mockReturnValue({ activeProfile: { id: 'me' }, profiles: [bro('me', 'Eu')], onlineBros: [] } as any);
      render(<NeonBroPresenceWidget />);
      expect(screen.queryByTestId('community-presence-card')).toBeNull();
    });

    it('tocar no título troca a comunidade ativa; na já ativa não faz nada', () => {
      renderGroups();
      fireEvent.click(screen.getByLabelText('Beta, comunidade ativa'));
      expect(selectCommunity).not.toHaveBeenCalled();
      fireEvent.click(screen.getByText('Alpha'));
      expect(selectCommunity).toHaveBeenCalledWith('Alpha');
    });

    it('provocar alguém de outra comunidade troca a comunidade ativa antes de ir ao Chilling', async () => {
      const onNavigate = renderGroups();
      fireEvent.click(screen.getAllByText('Ana')[0]);
      fireEvent.click(screen.getByText(/provoca/i));
      await waitFor(() => expect(onNavigate).toHaveBeenCalled());
      expect(selectCommunity).toHaveBeenCalledWith('Alpha');
    });
  });
});
