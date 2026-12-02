/**
 * @jest-environment jsdom
 */
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { RoutineDetailModal } from '../components/RoutineDetailModal';
import { WorkoutRoutine } from '../../../shared/types';

const base: WorkoutRoutine = {
  id: 'r1', title: 'Push A', target_muscle: 'Peito',
  exercises: [{ id: 'e1', name: 'Supino', defaultSets: 4, defaultReps: 10, targetMuscle: 'Peito' }],
};
const noop = jest.fn().mockResolvedValue(undefined);
const modal = (routine: WorkoutRoutine) => (
  <RoutineDetailModal
    visible routine={routine} onClose={jest.fn()} onUpdateRoutine={noop} onDeleteRoutine={noop}
    onAddExercisePress={jest.fn()} onUpdateExercise={noop} onRemoveExercise={noop}
  />
);

describe('RoutineDetailModal - campos da ficha', () => {
  it('não apaga o nome em edição quando um exercício da mesma ficha é salvo', () => {
    const { rerender } = render(modal(base));
    fireEvent.change(screen.getByPlaceholderText('Nome da ficha'), { target: { value: 'Push A pesado' } });

    rerender(modal({ ...base, exercises: [{ ...base.exercises[0], defaultReps: 8 }] }));

    expect((screen.getByPlaceholderText('Nome da ficha') as HTMLInputElement).value).toBe('Push A pesado');
  });

  it('carrega os dados ao abrir outra ficha', () => {
    const { rerender } = render(modal(base));
    fireEvent.change(screen.getByPlaceholderText('Nome da ficha'), { target: { value: 'rascunho' } });

    rerender(modal({ ...base, id: 'r2', title: 'Pull B' }));

    expect((screen.getByPlaceholderText('Nome da ficha') as HTMLInputElement).value).toBe('Pull B');
  });
});
