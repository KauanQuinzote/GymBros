/**
 * @jest-environment jsdom
 */
import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ActiveWorkoutScreen } from '../screens/ActiveWorkoutScreen';
import { useWorkout } from '../context/WorkoutContext';
import { WorkoutRoutine } from '../../../shared/types';

jest.mock('../context/WorkoutContext', () => ({
  useWorkout: jest.fn(),
}));

jest.mock('../components/RestTimerBar', () => ({
  RestTimerBar: () => null,
}));

jest.mock('../components/WorkoutFinishModal', () => ({
  WorkoutFinishModal: () => null,
}));

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn().mockResolvedValue(undefined),
  ImpactFeedbackStyle: { Light: 'light' },
}));

jest.mock('lucide-react-native', () => ({
  ArrowLeft: () => null,
  Check: () => null,
  CheckCircle2: () => null,
  ChevronDown: () => null,
  Dumbbell: () => null,
  Minus: () => null,
  Plus: () => null,
  Trash2: () => null,
}));

const mockedUseWorkout = useWorkout as jest.MockedFunction<typeof useWorkout>;

const routine: WorkoutRoutine = {
  id: 'routine-1',
  title: 'Treino de Peito',
  target_muscle: 'Peito',
  exercises: [
    {
      id: 'exercise-1',
      name: 'Supino reto',
      defaultSets: 4,
      defaultReps: 10,
      targetMuscle: 'Peito',
    },
  ],
};

describe('ActiveWorkoutScreen - registro de série', () => {
  const logSet = jest.fn().mockResolvedValue(undefined);
  const getLastExerciseLog = jest.fn().mockResolvedValue(null);

  beforeEach(() => {
    jest.clearAllMocks();
    mockedUseWorkout.mockReturnValue({
      activeSession: {
        id: 'session-1',
        user_id: 'profile-1',
        routine_id: routine.id,
        routine_name: routine.title,
        status: 'in_progress',
        current_exercise: 'Supino reto',
        current_set: 1,
        current_weight_kg: 0,
        bro_points_earned: 50,
        started_at: '2026-11-24T00:00:00.000Z',
      },
      partnerActiveSession: null,
      currentSetLogs: [],
      partnerSetLogs: [],
      routines: [routine],
      isSessionMinimized: false,
      startWorkout: jest.fn().mockResolvedValue(undefined),
      minimizeWorkout: jest.fn(),
      resumeWorkout: jest.fn(),
      logSet,
      finishWorkout: jest.fn().mockResolvedValue({ broPointsEarned: 150 }),
      cardioLogs: [],
      logCardio: jest.fn().mockResolvedValue(true),
      cancelWorkout: jest.fn().mockResolvedValue(undefined),
      restTimerSeconds: 60,
      isTimerRunning: false,
      startRestTimer: jest.fn(),
      restTimerSettings: {
        soundEnabled: true,
        hapticsEnabled: true,
        defaultRestDuration: 60,
      },
      updateRestTimerSettings: jest.fn().mockResolvedValue(undefined),
      addRoutine: jest.fn().mockResolvedValue(routine),
      updateRoutine: jest.fn().mockResolvedValue(undefined),
      deleteRoutine: jest.fn().mockResolvedValue(undefined),
      addExerciseToRoutine: jest.fn().mockResolvedValue(undefined),
      updateExerciseInRoutine: jest.fn().mockResolvedValue(undefined),
      removeExerciseFromRoutine: jest.fn().mockResolvedValue(undefined),
      getLastExerciseLog,
    });
  });

  it('envia o exercício atual, a carga e as repetições ao registrar uma série válida', async () => {
    render(<ActiveWorkoutScreen onFinish={jest.fn()} />);

    await waitFor(() => {
      expect(getLastExerciseLog).toHaveBeenCalledWith('Supino reto');
    });

    fireEvent.change(screen.getByDisplayValue('20'), {
      target: { value: '82.5' },
    });
    fireEvent.change(screen.getByDisplayValue('10'), {
      target: { value: '8' },
    });
    fireEvent.click(screen.getByText('Concluir série'));

    await waitFor(() => {
      expect(logSet).toHaveBeenCalledWith('Supino reto', 82.5, 8);
    });
  });

  it('aceita vírgula decimal na carga (teclado brasileiro) sem perder o ,5', async () => {
    render(<ActiveWorkoutScreen onFinish={jest.fn()} />);
    await waitFor(() => expect(getLastExerciseLog).toHaveBeenCalledWith('Supino reto'));

    fireEvent.change(screen.getByDisplayValue('20'), { target: { value: '82,5' } });
    fireEvent.click(screen.getByText('Concluir série'));

    await waitFor(() => expect(logSet).toHaveBeenCalledWith('Supino reto', 82.5, 10));
  });
});
