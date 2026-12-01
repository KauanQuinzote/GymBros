/**
 * @jest-environment jsdom
 */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { SessionsHistoryList } from '../components/SessionsHistoryList';
import { WorkoutSession } from '../../../shared/types';

// A API pública do workout exporta componentes com dependências nativas (SVG/áudio).
jest.mock('../../workout/components/RestTimerRing', () => ({ RestTimerRing: () => null }));
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(),
  selectionAsync: jest.fn(),
  ImpactFeedbackStyle: { Light: 'light' },
}));
jest.mock('../../workout/services/restTimerFeedback', () => ({
  RestTimerFeedbackService: { playCompletionFeedback: jest.fn() },
}));

const baseSession: WorkoutSession = {
  id: 'session-1',
  user_id: 'profile-1',
  routine_name: 'Treino de Peito',
  status: 'completed',
  bro_points_earned: 170,
  started_at: '2026-11-29T10:00:00.000Z',
};

describe('SessionsHistoryList - cardio (issue #10)', () => {
  it('exibe o resumo do cardio no histórico de treinos', () => {
    render(
      <SessionsHistoryList
        sessions={[
          {
            ...baseSession,
            cardio_summary: { entries: 1, total_minutes: 30, total_distance_km: 5, total_calories: 250, modalities: ['treadmill'] },
          },
        ]}
      />
    );

    expect(screen.getByText('Cardio: 30 min · 5 km · 250 kcal')).toBeTruthy();
  });

  it('não exibe linha de cardio para treinos sem cardio', () => {
    render(<SessionsHistoryList sessions={[baseSession]} />);

    expect(screen.queryByText(/^Cardio:/)).toBeNull();
  });
});
