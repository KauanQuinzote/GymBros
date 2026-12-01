/**
 * @jest-environment jsdom
 */
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AchievementCelebrationHost } from '../components/achievements/AchievementCelebrationHost';
import { CelebrationGate } from '../services/CelebrationGate';
import { AchievementService } from '../services/AchievementService';
import { useAuth } from '../../auth/context/AuthContext';
import { log, session } from '../__fixtures__/achievements';

jest.mock('../../auth/context/AuthContext', () => ({ useAuth: jest.fn() }));
jest.mock('expo-haptics', () => ({
  notificationAsync: jest.fn().mockResolvedValue(undefined),
  NotificationFeedbackType: { Success: 'success' },
}));

const profile = { id: 'bro-1', name: 'JM', initials: 'JM', avatar_color: '#0A84FF', bro_points: 0, streak: 0 };
const firstWorkout = { sessions: [session('2026-11-01T18:00', [log('Supino', 40)])], routines: [], nudges: [] };

const unlockTwo = async (profileId = 'bro-1') => {
  await AchievementService.sync(profileId, { sessions: [], routines: [], nudges: [] });
  await act(async () => {
    await AchievementService.sync(profileId, firstWorkout);
  });
};

describe('CelebrationGate', () => {
  beforeEach(() => CelebrationGate.resetForTests());

  it('fica segurado enquanto houver pelo menos um hold ativo', () => {
    const releaseA = CelebrationGate.hold();
    const releaseB = CelebrationGate.hold();
    releaseA();
    expect(CelebrationGate.isHeld()).toBe(true);
    releaseB();
    releaseB();
    expect(CelebrationGate.isHeld()).toBe(false);
  });
});

describe('AchievementCelebrationHost', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    AchievementService.resetForTests();
    CelebrationGate.resetForTests();
    (useAuth as jest.Mock).mockReturnValue({ activeProfile: profile });
  });

  it('celebra as conquistas novas em sequência, com carrossel', async () => {
    render(<AchievementCelebrationHost />);
    await unlockTwo();

    expect(screen.getByText('Conquista desbloqueada')).toBeTruthy();
    expect(screen.getByText('Primeiras Anilhas')).toBeTruthy();
    expect(screen.getByText('1 de 2')).toBeTruthy();
    expect(screen.getByText('+10 Bro Points')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Próxima' }));
    expect(screen.getByText('Primeiro Treino')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(screen.queryByText('Conquista desbloqueada')).toBeNull();
  });

  it('segura a celebração enquanto o modal de fim de treino está aberto', async () => {
    render(<AchievementCelebrationHost />);
    const release = CelebrationGate.hold();
    await unlockTwo();
    expect(screen.queryByText('Conquista desbloqueada')).toBeNull();

    act(() => release());

    expect(screen.getByText('Conquista desbloqueada')).toBeTruthy();
  });

  it('ignora conquistas de outro perfil', async () => {
    render(<AchievementCelebrationHost />);
    await unlockTwo('bro-2');
    expect(screen.queryByText('Conquista desbloqueada')).toBeNull();
  });
});
