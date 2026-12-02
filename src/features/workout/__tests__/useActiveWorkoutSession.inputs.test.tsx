/**
 * @jest-environment jsdom
 */
import { act, renderHook, waitFor } from '@testing-library/react';
import { useActiveWorkoutSession } from '../hooks/useActiveWorkoutSession';
import { ExerciseDefinition, WorkoutSetLog } from '../../../shared/types';

const supino: ExerciseDefinition = { id: 'e1', name: 'Supino', defaultSets: 4, defaultReps: 10, targetMuscle: 'Peito' };
const remada: ExerciseDefinition = { id: 'e2', name: 'Remada', defaultSets: 4, defaultReps: 12, targetMuscle: 'Costas' };
const lastLog = (name: string, weight: number): WorkoutSetLog => ({
  id: `l-${name}`, session_id: 's0', exercise_name: name, set_number: 1, weight_kg: weight, reps: 8, created_at: '2026-11-01T12:00:00.000Z',
});

describe('useActiveWorkoutSession - campos de carga e reps', () => {
  it('não sobrescreve o que o bro está digitando quando o contexto re-renderiza (ex.: timer de descanso)', async () => {
    const fetchLast = (name: string) => Promise.resolve(lastLog(name, 60));
    const { result, rerender } = renderHook(
      ({ getLast }) => useActiveWorkoutSession(supino, getLast),
      // Cada render recebe uma função nova, como o WorkoutContext fazia com .bind a cada tick.
      { initialProps: { getLast: (n: string) => fetchLast(n) } }
    );
    await waitFor(() => expect(result.current.weightKg).toBe('60'));

    act(() => result.current.setWeightKg('82,5'));
    act(() => result.current.setReps('6'));
    for (let i = 0; i < 3; i += 1) {
      rerender({ getLast: (n: string) => fetchLast(n) });
      await act(async () => { await Promise.resolve(); });
    }

    expect(result.current.weightKg).toBe('82,5');
    expect(result.current.reps).toBe('6');
  });

  it('preenche com o último treino ao trocar de exercício', async () => {
    const getLast = (name: string) => Promise.resolve(lastLog(name, name === 'Remada' ? 50 : 60));
    const { result, rerender } = renderHook(({ exercise }) => useActiveWorkoutSession(exercise, getLast), {
      initialProps: { exercise: supino },
    });
    await waitFor(() => expect(result.current.weightKg).toBe('60'));
    act(() => result.current.setWeightKg('70'));

    rerender({ exercise: remada });

    await waitFor(() => expect(result.current.weightKg).toBe('50'));
  });
});
