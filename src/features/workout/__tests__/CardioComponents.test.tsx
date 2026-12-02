/**
 * @jest-environment jsdom
 */
import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ActiveWorkoutScreen } from '../screens/ActiveWorkoutScreen';
import { useWorkout } from '../context/WorkoutContext';
import { CardioLogEntry, WorkoutRoutine, WorkoutSession } from '../../../shared/types';
import { CardioLogModal } from '../components/CardioLogModal';
import { CardioMetricsInputGrid } from '../components/CardioMetricsInputGrid';
import { toSupabaseSessionPayload } from '../utils/workoutFormatters';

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
  Activity: () => null,
  Bike: () => null,
  Footprints: () => null,
  Timer: () => null,
  TrendingUp: () => null,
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

describe('CardioMetricsInputGrid - interface dinâmica por modalidade', () => {
  const renderGrid = (modality: 'treadmill' | 'outdoor_run' | 'stairmaster', values = {}) =>
    render(<CardioMetricsInputGrid modality={modality} values={values} errors={{}} onChange={jest.fn()} />);

  it('Esteira mostra velocidade e inclinação', () => {
    renderGrid('treadmill');
    expect(screen.getByLabelText('Velocidade em km/h')).toBeTruthy();
    expect(screen.getByLabelText('Inclinação em %')).toBeTruthy();
    expect(screen.queryByText('Ritmo (pace)')).toBeNull();
  });

  it('Corrida externa mostra distância e calcula o pace ao vivo', () => {
    renderGrid('outdoor_run', { duration_minutes: '27.5', distance_km: '5' });
    expect(screen.getByLabelText('Distância em km')).toBeTruthy();
    expect(screen.queryByLabelText('Inclinação em %')).toBeNull();
    expect(screen.getByText('5:30 min/km')).toBeTruthy();
  });

  it('Simulador de escada pede apenas tempo e calorias', () => {
    renderGrid('stairmaster');
    expect(screen.getAllByRole('textbox')).toHaveLength(2);
  });
});

describe('CardioLogModal', () => {
  it('troca os campos ao selecionar outra modalidade e salva os valores digitados', async () => {
    const onSave = jest.fn().mockResolvedValue(true);
    const onClose = jest.fn();
    render(<CardioLogModal visible onSave={onSave} onClose={onClose} />);

    expect(screen.getByLabelText('Velocidade em km/h')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Modalidade Corrida Externa'));
    expect(screen.queryByLabelText('Velocidade em km/h')).toBeNull();

    fireEvent.change(screen.getByLabelText('Tempo em min'), { target: { value: '25' } });
    fireEvent.change(screen.getByLabelText('Distância em km'), { target: { value: '5' } });
    fireEvent.click(screen.getByText('Salvar cardio (+10 pts)'));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith('outdoor_run', { duration_minutes: '25', distance_km: '5' });
    });
    expect(onClose).toHaveBeenCalled();
  });

  it('exibe os campos obrigatórios faltantes sem chamar onSave', async () => {
    const onSave = jest.fn();
    render(<CardioLogModal visible onSave={onSave} onClose={jest.fn()} />);

    fireEvent.change(screen.getByLabelText('Tempo em min'), { target: { value: '30' } });
    fireEvent.click(screen.getByText('Salvar cardio (+10 pts)'));

    expect(await screen.findAllByText('Obrigatório')).toHaveLength(2);
    expect(onSave).not.toHaveBeenCalled();
  });
});

describe('CardioLogModal - salvar uma única vez (issue #66)', () => {
  const fill = () => {
    fireEvent.click(screen.getByLabelText('Modalidade Elíptico'));
    fireEvent.change(screen.getByLabelText('Tempo em min'), { target: { value: '20' } });
  };

  it('toques repetidos enquanto salva não duplicam o cardio', async () => {
    let finish: (ok: boolean) => void = () => {};
    const onSave = jest.fn(() => new Promise<boolean>((resolve) => { finish = resolve; }));
    const onClose = jest.fn();
    render(<CardioLogModal visible onSave={onSave} onClose={onClose} />);
    fill();
    const button = screen.getByText('Salvar cardio (+10 pts)');
    fireEvent.click(button);
    fireEvent.click(button);

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Salvando...')).toBeTruthy();
    finish(true);
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });

  it('se falhar, avisa e permite tentar de novo', async () => {
    const onSave = jest.fn().mockResolvedValue(false);
    const onClose = jest.fn();
    render(<CardioLogModal visible onSave={onSave} onClose={onClose} />);
    fill();
    fireEvent.click(screen.getByText('Salvar cardio (+10 pts)'));

    expect(await screen.findByText(/Não foi possível salvar o cardio/)).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Salvar cardio (+10 pts)'));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(2));
  });
});

describe('Cardio no treino ativo (issue #10)', () => {
  const logSet = jest.fn().mockResolvedValue(undefined);
  const logCardio = jest.fn().mockResolvedValue(true);
  const getLastExerciseLog = jest.fn().mockResolvedValue(null);
  let cardioLogs: CardioLogEntry[] = [];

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
      currentSetLogs: [],
      partnerSetLogs: [],
      routines: [routine],
      isSessionMinimized: false,
      startWorkout: jest.fn().mockResolvedValue(undefined),
      minimizeWorkout: jest.fn(),
      resumeWorkout: jest.fn(),
      logSet,
      finishWorkout: jest.fn().mockResolvedValue({ broPointsEarned: 150 }),
      cardioLogs,
      logCardio,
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


  beforeEach(() => {
    jest.clearAllMocks();
    cardioLogs = [];
    mockWorkout();
  });

  it('registra um cardio a partir da tela de treino', async () => {
    render(<ActiveWorkoutScreen onFinish={jest.fn()} />);
    expect(screen.getByText('Nenhum cardio registrado neste treino.')).toBeTruthy();

    fireEvent.click(screen.getByLabelText('Registrar cardio'));
    fireEvent.change(await screen.findByLabelText('Tempo em min'), { target: { value: '20' } });
    fireEvent.change(screen.getByLabelText('Velocidade em km/h'), { target: { value: '9' } });
    fireEvent.change(screen.getByLabelText('Inclinação em %'), { target: { value: '4' } });
    fireEvent.click(screen.getByText('Salvar cardio (+10 pts)'));

    await waitFor(() => {
      expect(logCardio).toHaveBeenCalledWith('treadmill', {
        duration_minutes: '20', avg_speed_kmh: '9', incline_percentage: '4',
      });
    });
    expect(await screen.findByText('Cardio salvo. +10 pts')).toBeTruthy();
  });

  it('mostra o cardio já registrado no resumo do treino', () => {
    cardioLogs = [
      { id: 'c-1', workout_id: 'session-1', modality: 'outdoor_run', duration_minutes: 25, distance_km: 5, pace_min_km: '5:00' },
    ];
    mockWorkout();
    render(<ActiveWorkoutScreen onFinish={jest.fn()} />);

    expect(screen.getByText('Cardio: 25 min · 5 km')).toBeTruthy();
    expect(screen.getByText('Corrida Externa · 25 min · 5 km · 5:00 min/km')).toBeTruthy();
  });
});

describe('Cardio na sincronização com o Supabase', () => {
  it('não envia cardio_summary para workout_sessions', () => {
    const session: WorkoutSession = {
      id: 'session-1', user_id: 'profile-1', routine_name: 'Treino de Peito', status: 'completed',
      bro_points_earned: 170, started_at: '2026-11-29T10:00:00.000Z',
      cardio_summary: { entries: 1, total_minutes: 30, total_distance_km: 5, total_calories: 250, modalities: ['treadmill'] },
    };
    expect(toSupabaseSessionPayload(session)).not.toHaveProperty('cardio_summary');
  });
});
