/**
 * @jest-environment jsdom
 */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { WorkoutSetLog } from '../../../shared/types';
import { LocalStorageService } from '../../../shared/services/storage';
import { ActiveExerciseTable } from '../components/ActiveExerciseTable';

jest.mock('../../../shared/services/storage', () => ({
  LocalStorageService: { getPreviousExerciseLogs: jest.fn() },
}));

const log = (id: string, weight: number, reps: number, extra: Partial<WorkoutSetLog> = {}): WorkoutSetLog => ({
  id, session_id: 's-now', exercise_name: 'Supino reto', set_number: Number(id.slice(-1)),
  weight_kg: weight, reps, created_at: '2026-12-01T10:00:00.000Z', ...extra,
});

const exercise = { id: 'e1', name: 'Supino reto', defaultSets: 4, defaultReps: 8, targetMuscle: 'Peito' };

describe('Coluna "Anterior" (padrão v2)', () => {
  it('pareia cada série de trabalho com a mesma posição do último treino e ignora aquecimentos', async () => {
    (LocalStorageService.getPreviousExerciseLogs as jest.Mock).mockResolvedValue([
      log('p-1', 70, 10, { session_id: 's-old' }),
      log('p-2', 72.5, 8, { session_id: 's-old' }),
    ]);

    render(
      <ActiveExerciseTable
        currentExercise={exercise}
        logsForCurrentExercise={[log('l-1', 30, 15, { set_type: 'warmup' }), log('l-2', 75, 8), log('l-3', 75, 7)]}
        lastHistoryText={null}
      />
    );

    await waitFor(() => expect(screen.getByTestId('set-row-previous-l-2').textContent).toBe('70 × 10'));
    expect(screen.getByTestId('set-row-previous-l-3').textContent).toBe('72,5 × 8');
    expect(screen.getByTestId('set-row-previous-l-1').textContent).toBe('—');
    expect(LocalStorageService.getPreviousExerciseLogs).toHaveBeenCalledWith('Supino reto', 's-now');
  });

  it('mostra cabeçalhos em caixa alta, incluindo Anterior', () => {
    (LocalStorageService.getPreviousExerciseLogs as jest.Mock).mockResolvedValue([]);
    render(<ActiveExerciseTable currentExercise={exercise} logsForCurrentExercise={[]} lastHistoryText={null} />);
    expect(screen.getByText('Anterior')).toBeTruthy();
  });
});
