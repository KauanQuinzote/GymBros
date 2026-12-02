/**
 * @jest-environment jsdom
 */
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { WorkoutSession } from '../../../shared/types';
import { LocalStorageService } from '../../../shared/services/storage';
import { ComparisonStatsRepository, WorkoutAnalyticsRepository } from '../../workout';
import { DashboardScreen } from '../screens/DashboardScreen';

jest.mock('expo-haptics', () => ({ impactAsync: jest.fn(), selectionAsync: jest.fn(), ImpactFeedbackStyle: { Light: 'light' } }));
jest.mock('../../workout/services/restTimerFeedback', () => ({ RestTimerFeedbackService: { playCompletionFeedback: jest.fn() } }));
jest.mock('../../auth', () => ({ useAuth: () => ({ activeProfile: { id: 'u-1', name: 'Diogo' } }) }));
jest.mock('../../communities', () => ({ useCommunity: () => ({ activeCommunity: { id: 'c-1', name: 'Bros da UNIFESP' } }) }));
jest.mock('../../../shared/services/storage', () => ({
  LocalStorageService: { getSessions: jest.fn(), getSetLogs: jest.fn(), getRoutines: jest.fn() },
}));

const storage = LocalStorageService as jest.Mocked<typeof LocalStorageService>;
const load = jest.spyOn(ComparisonStatsRepository, 'load');
const NOW = new Date(2026, 11, 1, 10, 0, 0);
const deciles = (start: number, step: number) => Array.from({ length: 9 }, (_, i) => start + i * step);

const at = (daysAgo: number, minutes = 0) => {
  const d = new Date(NOW);
  d.setDate(d.getDate() - daysAgo);
  d.setHours(18, minutes, 0, 0);
  return d.toISOString();
};

/** 12 treinos de 60 min nas últimas 4 semanas = 3 por semana. */
const mockLocalWorkouts = () => {
  const sessions: WorkoutSession[] = Array.from({ length: 12 }, (_, i) => ({
    id: `s-${i}`, user_id: 'u-1', routine_name: 'Treino', status: 'completed', bro_points_earned: 10,
    started_at: at(i * 2 + 1), ended_at: at(i * 2 + 1, 60),
  }));
  storage.getSessions.mockResolvedValue(sessions);
  storage.getSetLogs.mockResolvedValue([]);
  storage.getRoutines.mockResolvedValue([]);
};

const openComparison = async () => {
  render(<DashboardScreen now={NOW} />);
  fireEvent.click(await screen.findByRole('tab', { name: 'Comparar' }));
};

describe('Evolução: comparar com o grupo e com o app', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    WorkoutAnalyticsRepository.clearCache();
    mockLocalWorkouts();
  });

  it('keeps "Meu progresso" as the default mode', async () => {
    render(<DashboardScreen now={NOW} />);
    expect(await screen.findByRole('tab', { name: 'Meu progresso' })).toBeTruthy();
    expect(await screen.findByText('Força')).toBeTruthy();
    expect(load).not.toHaveBeenCalled();
  });

  it('shows your value against the group and the app median and percentile', async () => {
    load.mockResolvedValue({
      ok: true,
      app: { n: 120, metrics: { workouts_per_week: { n: 120, deciles: deciles(1, 0.5) } } },
      group: { n: 5, metrics: { workouts_per_week: { n: 5, deciles: deciles(2, 0.25) } } },
    });
    await openComparison();

    expect(await screen.findByText('Bros da UNIFESP')).toBeTruthy();
    expect(screen.getByText('5 ativos')).toBeTruthy();
    expect(screen.getByText('120 ativos')).toBeTruthy();
    expect(load).toHaveBeenCalledWith('c-1');
    const row = screen.getByTestId('comparison-workouts_per_week');
    expect(row.textContent).toContain('Treinos por semana');
    expect(row.textContent).toContain('Mais que 50% do app');
    expect(row.textContent).toContain('Mais que 50% do grupo');
    expect(row.textContent).toMatch(/mediana 3/);
    expect(screen.getByTestId('comparison-cardio_minutes').textContent).toContain('Sem cardio nas últimas 4 semanas');
  });

  it('explains when a reference has too few active people', async () => {
    load.mockResolvedValue({ ok: true, app: { n: 3, metrics: { workouts_per_week: null } }, group: null });
    await openComparison();
    const row = await screen.findByTestId('comparison-workouts_per_week');
    expect(row.textContent).toContain('Poucos bros ativos para comparar');
  });

  it('keeps your values and offers a retry when the comparison cannot load', async () => {
    load.mockResolvedValueOnce({ ok: false, reason: 'error' });
    await openComparison();

    expect(await screen.findByText('Não deu para carregar a comparação')).toBeTruthy();
    expect(screen.getByTestId('comparison-workouts_per_week').textContent).toContain('3');

    load.mockResolvedValueOnce({ ok: true, app: { n: 40, metrics: { workouts_per_week: { n: 40, deciles: deciles(1, 0.5) } } }, group: null });
    fireEvent.click(screen.getByText('Tentar de novo'));
    expect(await screen.findByText('40 ativos')).toBeTruthy();
    expect(load).toHaveBeenCalledTimes(2);
  });
});
