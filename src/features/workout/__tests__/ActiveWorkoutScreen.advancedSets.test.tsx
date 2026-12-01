/**
 * @jest-environment jsdom
 */
import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ActiveWorkoutScreen } from '../screens/ActiveWorkoutScreen';
import { useWorkout } from '../context/WorkoutContext';
import { WorkoutRoutine, WorkoutSetLog } from '../../../shared/types';
import * as Haptics from 'expo-haptics';
import { SetRowItem } from '../components/SetRowItem';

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
  selectionAsync: jest.fn().mockResolvedValue(undefined),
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
    {
      id: 'exercise-2',
      name: 'Crucifixo',
      defaultSets: 3,
      defaultReps: 12,
      targetMuscle: 'Peito',
    },
  ],
};

describe('Séries avançadas na tela de treino (issue #9)', () => {
  const logSet = jest.fn().mockResolvedValue(undefined);
  const getLastExerciseLog = jest.fn().mockResolvedValue(null);
  let currentSetLogs: WorkoutSetLog[] = [];

  beforeEach(() => {
    jest.clearAllMocks();
    currentSetLogs = [];
    mockWorkout();
  });

  const mockWorkout = () => {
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
      currentSetLogs,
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
  };


  const openSelectorAndPick = async (label: string) => {
    fireEvent.click(screen.getByLabelText('Alterar tipo de série'));
    fireEvent.click(await screen.findByLabelText(label));
  };

  it('registra uma série de aquecimento com set_type warmup e haptic ao alternar o tipo', async () => {
    render(<ActiveWorkoutScreen onFinish={jest.fn()} />);
    await waitFor(() => expect(getLastExerciseLog).toHaveBeenCalled());

    await openSelectorAndPick('Tipo Aquecimento');
    expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText('Concluir Série (+10 pts)'));

    await waitFor(() => {
      expect(logSet).toHaveBeenCalledWith('Supino reto', 20, 10, { setType: 'warmup' });
    });
  });

  it('envia cargas e repetições independentes para cada drop de um Drop-set', async () => {
    render(<ActiveWorkoutScreen onFinish={jest.fn()} />);
    await waitFor(() => expect(getLastExerciseLog).toHaveBeenCalled());

    await openSelectorAndPick('Tipo Drop-set');
    fireEvent.click(screen.getByText('Adicionar drop'));
    fireEvent.click(screen.getByText('Adicionar drop'));

    expect(screen.getByLabelText('Carga do drop 1')).toHaveProperty('value', '15');
    fireEvent.change(screen.getByLabelText('Carga do drop 2'), { target: { value: '10' } });
    fireEvent.change(screen.getByLabelText('Repetições do drop 2'), { target: { value: '6' } });
    fireEvent.click(screen.getByText('Concluir Série (+10 pts)'));

    await waitFor(() => {
      expect(logSet).toHaveBeenCalledWith('Supino reto', 20, 10, {
        setType: 'dropset',
        dropsetSubsets: [
          { weight_kg: 15, reps: 10 },
          { weight_kg: 10, reps: 6 },
        ],
      });
    });
  });

  it('bloqueia o Drop-set sem drops e avisa o usuário', async () => {
    const alertSpy = jest.spyOn(require('react-native').Alert, 'alert').mockImplementation(() => {});
    render(<ActiveWorkoutScreen onFinish={jest.fn()} />);
    await waitFor(() => expect(getLastExerciseLog).toHaveBeenCalled());

    await openSelectorAndPick('Tipo Drop-set');
    fireEvent.click(screen.getByText('Concluir Série (+10 pts)'));

    await waitFor(() => expect(alertSpy).toHaveBeenCalled());
    expect(logSet).not.toHaveBeenCalled();
    alertSpy.mockRestore();
  });

  it('agrupa 2 exercícios em Bi-set: registra sem descanso e alterna para o parceiro', async () => {
    render(<ActiveWorkoutScreen onFinish={jest.fn()} />);
    await waitFor(() => expect(getLastExerciseLog).toHaveBeenCalledWith('Supino reto'));

    await openSelectorAndPick('Tipo Bi-set');
    expect(screen.getByText('Bi-set com Crucifixo: alterne sem descanso')).toBeTruthy();

    fireEvent.click(screen.getByText('Concluir Série (+10 pts)'));

    await waitFor(() => {
      expect(logSet).toHaveBeenCalledWith('Supino reto', 20, 10, {
        setType: 'biset',
        bisetLinkedExercise: 'Crucifixo',
        skipRestTimer: true,
      });
    });
    await waitFor(() => expect(getLastExerciseLog).toHaveBeenCalledWith('Crucifixo'));
    expect(screen.getByText('Bi-set com Supino reto: alterne sem descanso')).toBeTruthy();
  });

  it('fecha a rodada do Bi-set com descanso quando o parceiro já registrou a sua metade', async () => {
    currentSetLogs = [
      {
        id: 'l-1', session_id: 'session-1', exercise_name: 'Supino reto', set_number: 1,
        weight_kg: 20, reps: 10, set_type: 'biset', biset_linked_exercise: 'Crucifixo',
        created_at: '2026-11-29T10:00:00.000Z',
      },
    ];
    mockWorkout();
    render(<ActiveWorkoutScreen onFinish={jest.fn()} />);
    await waitFor(() => expect(getLastExerciseLog).toHaveBeenCalled());

    await openSelectorAndPick('Tipo Bi-set');
    fireEvent.click(screen.getByText('2. Crucifixo').closest('[role="button"]') as Element);
    await screen.findByText('Padrão da Ficha: 12 reps');
    fireEvent.click(screen.getByText('Concluir Série (+10 pts)'));

    await waitFor(() => {
      expect(logSet).toHaveBeenCalledWith('Crucifixo', 20, 12, {
        setType: 'biset',
        bisetLinkedExercise: 'Supino reto',
        skipRestTimer: false,
      });
    });
  });

  it('não conta séries de aquecimento na meta de séries do exercício', async () => {
    currentSetLogs = [
      {
        id: 'w-1', session_id: 'session-1', exercise_name: 'Supino reto', set_number: 1,
        weight_kg: 20, reps: 15, set_type: 'warmup', created_at: '2026-11-29T10:00:00.000Z',
      },
    ];
    mockWorkout();
    render(<ActiveWorkoutScreen onFinish={jest.fn()} />);

    expect(await screen.findByText('Série #1 de 4')).toBeTruthy();
  });
});

describe('SetRowItem - badges minimalistas', () => {
  const baseLog: WorkoutSetLog = {
    id: 'log-1', session_id: 's-1', exercise_name: 'Supino reto', set_number: 1,
    weight_kg: 100, reps: 8, created_at: '2026-11-29T10:00:00.000Z',
  };

  it.each([
    ['warmup', 'W'],
    ['feeder', 'F'],
    ['dropset', 'D'],
    ['biset', 'B'],
  ] as const)('exibe o badge do tipo %s', (setType, badge) => {
    render(<SetRowItem log={{ ...baseLog, set_type: setType }} />);
    expect(screen.getByText(badge)).toBeTruthy();
  });

  it('não exibe badge para séries normais ou logs antigos', () => {
    render(<SetRowItem log={baseLog} />);
    ['W', 'F', 'D', 'B'].forEach((badge) => expect(screen.queryByText(badge)).toBeNull());
  });

  it('lista cada drop com sua carga e repetições', () => {
    render(
      <SetRowItem
        log={{ ...baseLog, set_type: 'dropset', dropset_subsets: [{ weight_kg: 80, reps: 6 }, { weight_kg: 60, reps: 5 }] }}
      />
    );
    expect(screen.getByText('Drop 1')).toBeTruthy();
    expect(screen.getByText('80 kg')).toBeTruthy();
    expect(screen.getByText('5 reps')).toBeTruthy();
  });
});
