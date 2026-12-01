/**
 * @jest-environment jsdom
 */
import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { WorkoutSession, WorkoutSetLog } from '../../../shared/types';
import { LocalStorageService } from '../../../shared/services/storage';
import { WorkoutAnalyticsRepository } from '../../workout';
import { DashboardScreen } from '../screens/DashboardScreen';

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(),
  selectionAsync: jest.fn(),
  notificationAsync: jest.fn(),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium' },
  NotificationFeedbackType: { Success: 'success' },
}));
jest.mock('../../workout/services/restTimerFeedback', () => ({
  RestTimerFeedbackService: { playCompletionFeedback: jest.fn() },
}));
jest.mock('../../../shared/components/HeaderBar', () => ({ HeaderBar: () => null }));
jest.mock('../../auth', () => ({
  useAuth: () => ({ activeProfile: { id: 'u-1', name: 'Diogo' } }),
}));
jest.mock('../../../shared/services/storage', () => ({
  LocalStorageService: {
    getSessions: jest.fn(),
    getSetLogs: jest.fn(),
    getRoutines: jest.fn(),
  },
}));

const storage = LocalStorageService as jest.Mocked<typeof LocalStorageService>;
const NOW = new Date(2026, 11, 1, 10, 0, 0);

const at = (daysAgo: number) => {
  const d = new Date(NOW);
  d.setDate(d.getDate() - daysAgo);
  d.setHours(18, 0, 0, 0);
  return d.toISOString();
};

const mockData = (sessions: { daysAgo: number; logs: [string, number, number][] }[]) => {
  const list: WorkoutSession[] = sessions.map((s, i) => ({
    id: `s-${i}`,
    user_id: 'u-1',
    routine_name: 'Treino',
    status: 'completed',
    bro_points_earned: 100,
    started_at: at(s.daysAgo),
    ended_at: at(s.daysAgo),
  }));
  storage.getSessions.mockResolvedValue(list);
  storage.getSetLogs.mockImplementation(async (id: string) => {
    const idx = Number(id.split('-')[1]);
    return sessions[idx].logs.map(([exercise, weight, reps], k): WorkoutSetLog => ({
      id: `${id}-${k}`, session_id: id, exercise_name: exercise, set_number: k + 1,
      weight_kg: weight, reps, created_at: at(sessions[idx].daysAgo),
    }));
  });
  storage.getRoutines.mockResolvedValue([
    {
      id: 'r-1', title: 'Peito', target_muscle: 'Peito',
      exercises: [{ id: 'e-1', name: 'Supino reto', defaultSets: 4, defaultReps: 8, targetMuscle: 'Peito' }],
    },
  ]);
};

describe('DashboardScreen (issue #13)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    WorkoutAnalyticsRepository.clearCache();
  });

  it('mostra um estado vazio com atalho para Treinos quando não há treinos concluídos', async () => {
    mockData([]);
    const onNavigateToWorkout = jest.fn();
    render(<DashboardScreen now={NOW} onNavigateToWorkout={onNavigateToWorkout} />);

    expect(await screen.findByText('Sua evolução aparece aqui')).toBeTruthy();
    fireEvent.click(screen.getByText('Ir para Treinos'));
    expect(onNavigateToWorkout).toHaveBeenCalled();
  });

  it('resume o período, aponta o platô e sugere o próximo passo', async () => {
    mockData([
      { daysAgo: 40, logs: [['Supino reto', 80, 10]] },
      { daysAgo: 30, logs: [['Supino reto', 90, 8], ['Supino reto', 90, 8]] },
      { daysAgo: 14, logs: [['Supino reto', 85, 8], ['Remada', 60, 10]] },
      { daysAgo: 2, logs: [['Supino reto', 88, 8], ['Supino reto', 88, 8], ['Remada', 65, 10]] },
    ]);
    render(<DashboardScreen now={NOW} />);

    expect(await screen.findByLabelText(/Treinos: 4/)).toBeTruthy();
    expect(screen.getByText('Força')).toBeTruthy();
    expect(screen.getByTestId('progression-insight').textContent).toMatch(/Sem recorde há 4 semanas.*\+2,5 kg/);

    fireEvent.click(screen.getByRole('button', { name: 'Remada' }));
    expect(screen.getByTestId('progression-insight').textContent).toMatch(/mais 1 sessão/);

    expect(screen.getByLabelText('Peito: 2 séries, abaixo de 10')).toBeTruthy();
  });

  it('lista os recordes recentes com o ganho sobre a marca anterior', async () => {
    mockData([
      { daysAgo: 20, logs: [['Supino reto', 80, 10]] },
      { daysAgo: 5, logs: [['Supino reto', 90, 8]] },
    ]);
    render(<DashboardScreen now={NOW} />);

    await screen.findByText('Recordes recentes');
    expect(screen.getByText('90 kg × 8 · 26 nov')).toBeTruthy();
    expect(screen.getByText('114 kg')).toBeTruthy();
    expect(screen.getByText('+7,3 kg')).toBeTruthy();
  });

  it('recalcula ao trocar o período', async () => {
    mockData([
      { daysAgo: 3, logs: [['Supino reto', 80, 10]] },
      { daysAgo: 60, logs: [['Supino reto', 80, 10]] },
      { daysAgo: 200, logs: [['Supino reto', 80, 10]] },
    ]);
    render(<DashboardScreen now={NOW} />);

    expect(await screen.findByLabelText(/Treinos: 2/)).toBeTruthy();
    fireEvent.click(within(screen.getByRole('tablist')).getByText('1M'));
    expect(screen.getByLabelText(/Treinos: 1, \+?/)).toBeTruthy();
    fireEvent.click(within(screen.getByRole('tablist')).getByText('Tudo'));
    expect(screen.getByLabelText('Treinos: 3')).toBeTruthy();
  });
});
