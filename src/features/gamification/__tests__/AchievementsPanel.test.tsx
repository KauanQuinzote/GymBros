/**
 * @jest-environment jsdom
 */
import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AchievementsPanel } from '../components/achievements/AchievementsPanel';
import { useAuth } from '../../auth/context/AuthContext';
import { LocalStorageService } from '../../../shared/services/storage';
import { WorkoutAnalyticsRepository } from '../../workout/services/workoutAnalyticsRepository';
import { AchievementService } from '../services/AchievementService';

jest.mock('../../auth/context/AuthContext', () => ({ useAuth: jest.fn() }));

const profile = { id: 'bro-1', name: 'JM', initials: 'JM', avatar_color: '#0A84FF', bro_points: 0, streak: 0 };

const saveWorkout = async (id: string, day: number, weight: number) => {
  const started = new Date(2026, 10, day, 18).toISOString();
  await LocalStorageService.saveSession({
    id, user_id: 'bro-1', routine_name: 'Peito', status: 'completed', bro_points_earned: 100,
    started_at: started, ended_at: started,
  });
  await LocalStorageService.saveSetLog(id, {
    id: `${id}-log`, session_id: id, exercise_name: 'Supino Reto', set_number: 1, weight_kg: weight, reps: 8, created_at: started,
  });
};

describe('AchievementsPanel', () => {
  const addBroPoints = jest.fn().mockResolvedValue(undefined);

  beforeEach(async () => {
    await AsyncStorage.clear();
    WorkoutAnalyticsRepository.clearCache();
    AchievementService.resetForTests();
    addBroPoints.mockClear();
    (useAuth as jest.Mock).mockReturnValue({ activeProfile: profile, addBroPoints });
  });

  it('no primeiro acesso mostra o que o histórico já merecia, sem creditar pontos', async () => {
    await saveWorkout('s1', 2, 60);
    await saveWorkout('s2', 3, 62.5);
    await saveWorkout('s3', 4, 65);

    render(<AchievementsPanel />);

    expect(await screen.findByText(/você já tinha 5 conquistas/i)).toBeTruthy();
    expect(addBroPoints).not.toHaveBeenCalled();
    expect(screen.getByText('Nível')).toBeTruthy();
    expect(screen.getByText('Quase lá')).toBeTruthy();
  });

  it('mostra o aviso do cálculo inicial feito no login uma única vez', async () => {
    await saveWorkout('s1', 2, 60);
    await saveWorkout('s2', 3, 62.5);
    await saveWorkout('s3', 4, 65);
    await AchievementService.ensureBaseline('bro-1');

    const first = render(<AchievementsPanel />);
    expect(await screen.findByText(/você já tinha 5 conquistas/i)).toBeTruthy();
    first.unmount();

    render(<AchievementsPanel />);
    await screen.findByText(/Trilhas · 5 de/);
    expect(screen.queryByText(/você já tinha/i)).toBeNull();
  });

  it('mostra trilhas secretas como "???" e filtra por categoria', async () => {
    render(<AchievementsPanel />);
    await screen.findByText(/Trilhas · 0 de/);

    expect(screen.getAllByText('???').length).toBe(4);
    expect(screen.getByText('Peso Pesado')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'Cardio' }));

    expect(screen.queryByText('Peso Pesado')).toBeNull();
    expect(screen.getByText('Maratonista')).toBeTruthy();
  });

  it('abre o detalhe da trilha com os níveis e as recompensas', async () => {
    await saveWorkout('s1', 2, 60);
    render(<AchievementsPanel />);
    await screen.findByText(/Trilhas · /);

    fireEvent.click(screen.getByRole('button', { name: /Peso Pesado/ }));

    await waitFor(() => expect(screen.getByRole('button', { name: 'Fechar' })).toBeTruthy());
    expect(screen.getByText('Clube 100')).toBeTruthy();
    expect(screen.getByText('Faça uma série de trabalho com 100 kg ou mais.')).toBeTruthy();
    expect(screen.getByText(/100 de 100|60 de 100/)).toBeTruthy();
  });
});
