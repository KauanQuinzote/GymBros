/**
 * @jest-environment jsdom
 */
import React from 'react';
import { act, render, screen } from '@testing-library/react';
import { LocalStorageService } from '../../../shared/services/storage';
import { HomeStreakSection } from '../components/home/HomeStreakSection';

jest.mock('../../workout/services/restTimerFeedback', () => ({
  RestTimerFeedbackService: { playCompletionFeedback: jest.fn() },
}));

const profile = (streak: number, last_workout_date?: string) => ({
  id: 'u-1', name: 'JM', initials: 'JM', avatar_color: '#0A84FF', bro_points: 0, streak, last_workout_date,
});
const show = async (streak: number, last?: string) => {
  await act(async () => {
    render(<HomeStreakSection profile={profile(streak, last)} />);
  });
};
const states = () => screen.getAllByTestId(/^week-day-/).map((el) => el.getAttribute('data-testid')!.replace('week-day-', ''));

describe('HomeStreakSection', () => {
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date(2026, 11, 2, 23, 59, 30)); // quarta
    jest.spyOn(LocalStorageService, 'getSessions').mockResolvedValue([]);
    jest.spyOn(LocalStorageService, 'getRoutines').mockResolvedValue([]);
  });
  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('zera a sequência de quem ficou parado', async () => {
    await show(9, '2026-11-20');
    expect(screen.getByLabelText('0 dias seguidos')).toBeTruthy();
    expect(screen.getByText('Treine hoje para começar')).toBeTruthy();
  });

  it('sem histórico no aparelho, os dias da sequência aparecem marcados', async () => {
    await show(2, '2026-12-01');
    expect(screen.getByText('Treine hoje para manter')).toBeTruthy();
    expect(states()).toEqual(['done', 'done', 'today', 'future', 'future', 'future', 'future']);
  });

  it('treino de hoje marcado', async () => {
    await show(1, '2026-12-02');
    expect(screen.getByText('Treino de hoje feito')).toBeTruthy();
    expect(states().slice(0, 3)).toEqual(['missed', 'missed', 'done']);
  });

  it('atualiza na virada do dia com o app aberto', async () => {
    await show(3, '2026-12-01');
    expect(screen.getByLabelText('3 dias seguidos')).toBeTruthy();
    await act(async () => {
      jest.advanceTimersByTime(60_000);
    });
    expect(screen.getByLabelText('0 dias seguidos')).toBeTruthy();
    expect(states()[3]).toBe('today');
  });
});
