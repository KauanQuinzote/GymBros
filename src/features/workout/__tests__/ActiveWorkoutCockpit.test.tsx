/**
 * @jest-environment jsdom
 */
import React from 'react';
import { Alert } from 'react-native';
import { render, screen, fireEvent, waitFor, renderHook, act } from '@testing-library/react';
import * as Haptics from 'expo-haptics';
import { ActiveWorkoutTop } from '../components/ActiveWorkoutTop';
import { RestTimerBar } from '../components/RestTimerBar';
import { RestTimerRing } from '../components/RestTimerRing';
import { ExerciseTabList } from '../components/ExerciseTabList';
import { ActiveExerciseTable } from '../components/ActiveExerciseTable';
import { SetRegisterForm } from '../components/SetRegisterForm';
import { WorkoutFinishModal } from '../components/WorkoutFinishModal';
import { ActiveWorkoutScreen } from '../screens/ActiveWorkoutScreen';
import { useActiveWorkoutSession } from '../hooks/useActiveWorkoutSession';
import { useWorkout } from '../context/WorkoutContext';
import { ExerciseDefinition, WorkoutRoutine, WorkoutSession, WorkoutSetLog } from '../../../shared/types';

jest.mock('lucide-react-native', () => {
  const React = require('react');
  return {
    ChevronDown: () => null,
    Trash2: () => null,
    Plus: () => null,
    Minus: () => null,
    RotateCcw: () => null,
    Timer: ({ color }: { color?: string }) =>
      React.createElement('span', { 'data-testid': 'lucide-timer', 'data-color': color }),
    Check: () => React.createElement('span', { 'data-testid': 'lucide-check' }),
    Dumbbell: () => null,
    CheckCircle2: () => null,
    Award: () => null,
    Zap: () => null,
    ArrowRight: () => null,
  };
});

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn().mockResolvedValue(undefined),
  ImpactFeedbackStyle: {
    Light: 'light',
    Medium: 'medium',
    Heavy: 'heavy',
  },
}));

jest.mock('react-native-svg', () => {
  const React = require('react');
  const MockSvg = ({ children }: { children?: React.ReactNode }) => React.createElement('svg', null, children);
  return {
    __esModule: true,
    default: MockSvg,
    Circle: ({ strokeDashoffset, stroke }: { strokeDashoffset?: number; stroke?: string }) =>
      React.createElement('circle', { 'data-stroke-dashoffset': strokeDashoffset, stroke }),
    Defs: ({ children }: { children?: React.ReactNode }) => React.createElement('defs', null, children),
    LinearGradient: ({ children }: { children?: React.ReactNode }) => React.createElement('linearGradient', null, children),
    Stop: ({ stopColor, offset }: { stopColor?: string; offset?: string }) =>
      React.createElement('stop', { 'data-stop-color': stopColor, offset }),
  };
});

jest.mock('../context/WorkoutContext', () => ({
  useWorkout: jest.fn(),
}));

const mockedUseWorkout = useWorkout as jest.MockedFunction<typeof useWorkout>;

describe('ActiveWorkoutCockpit (Ticket 03)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('ActiveWorkoutTop', () => {
    it('renders routine name, elapsed timer, and BroPoints, and triggers onMinimize', () => {
      const onMinimize = jest.fn();
      const onDiscard = jest.fn();
      const onComplete = jest.fn();

      render(
        <ActiveWorkoutTop
          routineName="Push Day"
          broPointsEarned={80}
          elapsedText="12:34"
          onMinimize={onMinimize}
          onDiscard={onDiscard}
          onComplete={onComplete}
        />
      );

      expect(screen.getByText('Push Day')).toBeTruthy();
      expect(screen.getByText('12:34')).toBeTruthy();
      expect(screen.getByText('80 pts')).toBeTruthy();

      fireEvent.click(screen.getByLabelText('Minimizar treino'));
      expect(onMinimize).toHaveBeenCalledTimes(1);
    });

    it('confirms via ConfirmModal before calling onDiscard', () => {
      const onDiscard = jest.fn();

      render(
        <ActiveWorkoutTop
          routineName="Push Day"
          broPointsEarned={50}
          onMinimize={jest.fn()}
          onDiscard={onDiscard}
          onComplete={jest.fn()}
        />
      );

      expect(screen.getByText('00:00')).toBeTruthy();

      fireEvent.click(screen.getByLabelText('Descartar treino'));
      expect(screen.getByText('Descartar treino?')).toBeTruthy();
      expect(onDiscard).not.toHaveBeenCalled();

      fireEvent.click(screen.getByText('Descartar'));
      expect(onDiscard).toHaveBeenCalledTimes(1);
    });
  });

  it('treino vazio: Finalizar avisa em vez de concluir', () => {
    const onComplete = jest.fn();
    render(
      <ActiveWorkoutTop routineName="Push Day" broPointsEarned={50} isEmpty onMinimize={jest.fn()} onDiscard={jest.fn()} onComplete={onComplete} />
    );

    fireEvent.click(screen.getByText('Finalizar'));

    expect(screen.getByText('Treino vazio')).toBeTruthy();
    expect(onComplete).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Cancelar'));
    expect(screen.queryByText('Treino vazio')).toBeNull();
  });

  describe('SetRegisterForm', () => {
    const exercise: ExerciseDefinition = {
      id: 'ex-1',
      name: 'Supino Reto',
      defaultSets: 3,
      defaultReps: 10,
      targetMuscle: 'Peito',
    };

    it('adjusts weight (±2.5kg) and reps (±1) via steppers and triggers Haptics + onAddSet on submit', async () => {
      const onStepWeight = jest.fn();
      const onStepReps = jest.fn();
      const onAddSet = jest.fn();

      render(
        <SetRegisterForm
          currentExercise={exercise}
          currentSetsCount={0}
          weightKg="60"
          reps="10"
          onChangeWeight={jest.fn()}
          onChangeReps={jest.fn()}
          onStepWeight={onStepWeight}
          onStepReps={onStepReps}
          onAddSet={onAddSet}
          onNextExercise={jest.fn()}
          hasNextExercise={true}
        />
      );

      fireEvent.click(screen.getByLabelText('Diminuir carga'));
      expect(onStepWeight).toHaveBeenCalledWith(-2.5);

      fireEvent.click(screen.getByLabelText('Aumentar carga'));
      expect(onStepWeight).toHaveBeenCalledWith(2.5);

      fireEvent.click(screen.getByLabelText('Diminuir repetições'));
      expect(onStepReps).toHaveBeenCalledWith(-1);

      fireEvent.click(screen.getByLabelText('Aumentar repetições'));
      expect(onStepReps).toHaveBeenCalledWith(1);

      fireEvent.click(screen.getByText(/Concluir Série/i));
      await waitFor(() => {
        expect(Haptics.impactAsync).toHaveBeenCalledWith(Haptics.ImpactFeedbackStyle.Light);
      });
      expect(onAddSet).toHaveBeenCalledTimes(1);
    });

    it('renders completed state, extra set action, and next exercise CTA when target sets reached', async () => {
      const onAddSet = jest.fn();
      const onNextExercise = jest.fn();

      render(
        <SetRegisterForm
          currentExercise={exercise}
          currentSetsCount={3}
          weightKg="60"
          reps="10"
          onChangeWeight={jest.fn()}
          onChangeReps={jest.fn()}
          onStepWeight={jest.fn()}
          onStepReps={jest.fn()}
          onAddSet={onAddSet}
          onNextExercise={onNextExercise}
          hasNextExercise={true}
        />
      );

      expect(screen.getByText(/Exercício Concluído/i)).toBeTruthy();

      fireEvent.click(screen.getByText(/Próximo Exercício/i));
      expect(onNextExercise).toHaveBeenCalledTimes(1);

      fireEvent.click(screen.getByText(/Série Extra/i));
      await waitFor(() => {
        expect(Haptics.impactAsync).toHaveBeenCalledWith(Haptics.ImpactFeedbackStyle.Light);
      });
      expect(onAddSet).toHaveBeenCalledTimes(1);
    });
  });

  describe('ActiveWorkoutScreen', () => {
    const routine: WorkoutRoutine = {
      id: 'routine-1',
      title: 'Upper Body',
      target_muscle: 'Peito',
      exercises: [
        { id: 'ex-1', name: 'Supino Reto', defaultSets: 4, defaultReps: 10, targetMuscle: 'Peito' },
        { id: 'ex-2', name: 'Remada Curvada', defaultSets: 3, defaultReps: 12, targetMuscle: 'Costas' },
      ],
    };

    const session: WorkoutSession = {
      id: 'session-1',
      user_id: 'user-1',
      routine_id: 'routine-1',
      routine_name: 'Upper Body',
      status: 'in_progress',
      current_exercise: 'Supino Reto',
      current_set: 1,
      current_weight_kg: 60,
      bro_points_earned: 50,
      started_at: new Date(Date.now() - 65000).toISOString(),
    };

    const setLogs: WorkoutSetLog[] = [
      {
        id: 'log-1',
        session_id: 'session-1',
        exercise_name: 'Supino Reto',
        set_number: 1,
        weight_kg: 60,
        reps: 10,
        created_at: new Date().toISOString(),
      },
    ];

    it('renders exercise progress, switches exercises, minimizes session, and finishes workout', async () => {
      const minimizeWorkout = jest.fn();
      const cancelWorkout = jest.fn().mockResolvedValue(undefined);
      const finishWorkout = jest.fn().mockResolvedValue({ broPointsEarned: 160 });
      const logSet = jest.fn().mockResolvedValue(undefined);
      const getLastExerciseLog = jest.fn().mockResolvedValue(null);
      const onFinish = jest.fn();

      mockedUseWorkout.mockReturnValue({
        activeSession: session,
        partnerActiveSession: null,
        currentSetLogs: setLogs,
        partnerSetLogs: [],
        routines: [routine],
        isSessionMinimized: false,
        startWorkout: jest.fn(),
        minimizeWorkout,
        resumeWorkout: jest.fn(),
        logSet,
        finishWorkout,
        cardioLogs: [],
        logCardio: jest.fn().mockResolvedValue(true),
        cancelWorkout,
        restTimerSeconds: 45,
        isTimerRunning: true,
        startRestTimer: jest.fn(),
        restTimerSettings: { soundEnabled: true, hapticsEnabled: true, defaultRestDuration: 60 },
        updateRestTimerSettings: jest.fn().mockResolvedValue(undefined),
        addRoutine: jest.fn(),
        updateRoutine: jest.fn(),
        deleteRoutine: jest.fn(),
        addExerciseToRoutine: jest.fn(),
        updateExerciseInRoutine: jest.fn(),
        removeExerciseFromRoutine: jest.fn(),
        getLastExerciseLog,
      });

      render(<ActiveWorkoutScreen onFinish={onFinish} />);

      await waitFor(() => {
        expect(screen.getByText('Upper Body')).toBeTruthy();
      });

      expect(screen.getByText('1/4 séries')).toBeTruthy();
      expect(screen.getByText('50 pts')).toBeTruthy();

      fireEvent.click(screen.getByRole('button', { name: '2. Remada Curvada' }));
      await waitFor(() => {
        expect(screen.getByText('0/3 séries')).toBeTruthy();
      });

      fireEvent.click(screen.getByLabelText('Minimizar treino'));
      expect(minimizeWorkout).toHaveBeenCalledTimes(1);

      fireEvent.click(screen.getByText(/Finalizar/i));
      await waitFor(() => {
        expect(finishWorkout).toHaveBeenCalledTimes(1);
        expect(screen.getByText('+160 Bro Points')).toBeTruthy();
      });

      fireEvent.click(screen.getByText(/Concluir & Salvar/i));
      expect(onFinish).toHaveBeenCalledTimes(1);
    });
  });
});

describe('[Cyclomatic Coverage] ActiveWorkoutCockpit', () => {
  const buildWorkoutContext = (overrides: Record<string, unknown> = {}) => ({
    activeSession: null,
    partnerActiveSession: null,
    currentSetLogs: [],
    partnerSetLogs: [],
    routines: [],
    isSessionMinimized: false,
    startWorkout: jest.fn(),
    minimizeWorkout: jest.fn(),
    resumeWorkout: jest.fn(),
    logSet: jest.fn().mockResolvedValue(undefined),
    finishWorkout: jest.fn().mockResolvedValue({ broPointsEarned: 0 }),
    cardioLogs: [],
    logCardio: jest.fn().mockResolvedValue(true),
    cancelWorkout: jest.fn().mockResolvedValue(undefined),
    restTimerSeconds: 0,
    isTimerRunning: false,
    startRestTimer: jest.fn(),
    restTimerSettings: { soundEnabled: true, hapticsEnabled: true, defaultRestDuration: 60 },
    updateRestTimerSettings: jest.fn().mockResolvedValue(undefined),
    addRoutine: jest.fn(),
    updateRoutine: jest.fn(),
    deleteRoutine: jest.fn(),
    addExerciseToRoutine: jest.fn(),
    updateExerciseInRoutine: jest.fn(),
    removeExerciseFromRoutine: jest.fn(),
    getLastExerciseLog: jest.fn().mockResolvedValue(null),
    ...overrides,
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  describe('useActiveWorkoutSession', () => {
    const exerciseWithReps: ExerciseDefinition = {
      id: 'ex-hook-1',
      name: 'Agachamento',
      defaultSets: 4,
      defaultReps: 12,
      targetMuscle: 'Pernas',
    };

    const exerciseZeroReps: ExerciseDefinition = {
      id: 'ex-hook-2',
      name: 'Panturrilha',
      defaultSets: 3,
      defaultReps: 0,
      targetMuscle: 'Pernas',
    };

    it('initializes elapsedText to 00:00 when startedAt is omitted and resets to 00:00 when removed', () => {
      jest.useFakeTimers();
      const baseNow = new Date('2026-11-28T12:00:00.000Z').getTime();
      jest.setSystemTime(baseNow);
      const getLastExerciseLog = jest.fn().mockResolvedValue(null);

      const { result, rerender } = renderHook(
        ({ startedAt }: { startedAt?: string }) =>
          useActiveWorkoutSession(undefined, getLastExerciseLog, startedAt),
        { initialProps: { startedAt: undefined as string | undefined } }
      );

      expect(result.current.elapsedText).toBe('00:00');
      expect(getLastExerciseLog).not.toHaveBeenCalled();

      act(() => {
        jest.advanceTimersByTime(3000);
      });
      expect(result.current.elapsedText).toBe('00:00');

      rerender({ startedAt: new Date(Date.now() - 65000).toISOString() });
      expect(result.current.elapsedText).toBe('01:05');

      act(() => {
        jest.advanceTimersByTime(2000);
      });
      expect(result.current.elapsedText).toBe('01:07');

      rerender({ startedAt: undefined });
      expect(result.current.elapsedText).toBe('00:00');
    });

    it('loads weight/reps/lastHistoryText from previous log when getLastExerciseLog returns a log', async () => {
      const previousLog: WorkoutSetLog = {
        id: 'prev-1',
        session_id: 's-prev',
        exercise_name: 'Agachamento',
        set_number: 3,
        weight_kg: 82.5,
        reps: 8,
        created_at: '2026-11-20T10:00:00.000Z',
      };
      const getLastExerciseLog = jest.fn().mockResolvedValue(previousLog);

      const { result } = renderHook(() =>
        useActiveWorkoutSession(exerciseWithReps, getLastExerciseLog)
      );

      await waitFor(() => {
        expect(result.current.lastHistoryText).toBe('Último treino: 82,5 kg × 8 reps');
      });
      expect(result.current.weightKg).toBe('82,5');
      expect(result.current.reps).toBe('8');
    });

    it('falls back to defaultReps or 10 when getLastExerciseLog returns null', async () => {
      const getLastExerciseLog = jest.fn().mockResolvedValue(null);

      const { result, rerender } = renderHook(
        ({ ex }: { ex: ExerciseDefinition }) => useActiveWorkoutSession(ex, getLastExerciseLog),
        { initialProps: { ex: exerciseWithReps } }
      );

      await waitFor(() => {
        expect(result.current.lastHistoryText).toBe('Padrão da Ficha: 12 reps');
      });
      expect(result.current.weightKg).toBe('20');
      expect(result.current.reps).toBe('12');

      rerender({ ex: exerciseZeroReps });

      await waitFor(() => {
        expect(result.current.lastHistoryText).toBe('Padrão da Ficha: 10 reps');
      });
      expect(result.current.weightKg).toBe('20');
      expect(result.current.reps).toBe('10');
    });

    it('ignores async getLastExerciseLog resolution after unmount and updates weight/reps via steppers', async () => {
      let resolveLog!: (value: WorkoutSetLog | null) => void;
      const pendingPromise = new Promise<WorkoutSetLog | null>((resolve) => {
        resolveLog = resolve;
      });
      const getLastExerciseLog = jest.fn().mockReturnValue(pendingPromise);

      const { result, unmount } = renderHook(() =>
        useActiveWorkoutSession(exerciseWithReps, getLastExerciseLog)
      );

      act(() => {
        result.current.stepWeight(2.5);
        result.current.stepRepsCount(-1);
      });
      expect(result.current.weightKg).toBe('22,5');
      expect(result.current.reps).toBe('9');

      unmount();

      await act(async () => {
        resolveLog({
          id: 'late-log',
          session_id: 's-late',
          exercise_name: 'Agachamento',
          set_number: 1,
          weight_kg: 100,
          reps: 5,
          created_at: '2026-11-28T10:00:00.000Z',
        });
        await pendingPromise;
      });

      expect(result.current.weightKg).toBe('22,5');
      expect(result.current.lastHistoryText).toBeNull();
    });
  });

  describe('ActiveWorkoutTop', () => {
    it('uses 00:00 fallback when elapsedText is omitted and keeps onDiscard uncalled on Cancel', () => {
      const onDiscard = jest.fn();
      const onComplete = jest.fn();

      const { rerender } = render(
        <ActiveWorkoutTop
          routineName="Leg Day"
          broPointsEarned={0}
          onMinimize={jest.fn()}
          onDiscard={onDiscard}
          onComplete={onComplete}
        />
      );

      expect(screen.getByText('00:00')).toBeTruthy();
      expect(screen.getByText('0 pts')).toBeTruthy();

      fireEvent.click(screen.getByLabelText('Descartar treino'));
      expect(screen.getByText('Descartar treino?')).toBeTruthy();
      fireEvent.click(screen.getByText('Cancelar'));
      expect(onDiscard).not.toHaveBeenCalled();
      expect(screen.queryByText('Descartar treino?')).toBeNull();

      fireEvent.click(screen.getByLabelText('Descartar treino'));
      fireEvent.click(screen.getByText('Descartar'));
      expect(onDiscard).toHaveBeenCalledTimes(1);

      rerender(
        <ActiveWorkoutTop
          routineName="Leg Day"
          broPointsEarned={30}
          elapsedText="04:15"
          onMinimize={jest.fn()}
          onDiscard={onDiscard}
          onComplete={onComplete}
        />
      );

      expect(screen.getByText('04:15')).toBeTruthy();
      fireEvent.click(screen.getByText('Finalizar'));
      expect(onComplete).toHaveBeenCalledTimes(1);
    });
  });

  describe('RestTimerBar & RestTimerRing', () => {
    it('returns null when !isTimerRunning && restTimerSeconds === 0, and renders when running or seconds > 0', () => {
      mockedUseWorkout.mockReturnValue(
        buildWorkoutContext({ isTimerRunning: false, restTimerSeconds: 0 }) as ReturnType<typeof useWorkout>
      );

      const { container, rerender } = render(<RestTimerBar />);
      expect(container.innerHTML).toBe('');
      expect(screen.queryByText('Descanso')).toBeNull();

      // isTimerRunning true at 0s -> visible with rose color (#FF453A)
      mockedUseWorkout.mockReturnValue(
        buildWorkoutContext({ isTimerRunning: true, restTimerSeconds: 0 }) as ReturnType<typeof useWorkout>
      );
      rerender(<RestTimerBar />);
      expect(screen.getByText('Descanso')).toBeTruthy();
      expect(screen.getByText('00:00')).toBeTruthy();
      expect(screen.getByTestId('rest-timer-progress').getAttribute('data-color')).toBe('#FF453A');

      // isTimerRunning false with restTimerSeconds > 0 -> still visible with amber (#FF9F0A)
      mockedUseWorkout.mockReturnValue(
        buildWorkoutContext({ isTimerRunning: false, restTimerSeconds: 15 }) as ReturnType<typeof useWorkout>
      );
      rerender(<RestTimerBar />);
      expect(screen.getByText('00:15')).toBeTruthy();
      expect(screen.getByTestId('rest-timer-progress').getAttribute('data-color')).toBe('#FF9F0A');
    });

    it('applies color thresholds at boundaries (31 emerald, 30 amber, 10 amber, 9 rose) and handles ±15s / reset', () => {
      const startRestTimer = jest.fn();

      // Boundary 31 (> 30 -> emerald #30D158 -> #0A84FF)
      mockedUseWorkout.mockReturnValue(
        buildWorkoutContext({ isTimerRunning: true, restTimerSeconds: 31, startRestTimer }) as ReturnType<typeof useWorkout>
      );
      const { container, rerender } = render(<RestTimerBar />);
      expect(screen.getByText('00:31')).toBeTruthy();
      expect(screen.getByTestId('rest-timer-progress').getAttribute('data-color')).toBe('#30D158');

      // Boundary 30 (10..30 -> amber #FF9F0A -> #FFD60A)
      mockedUseWorkout.mockReturnValue(
        buildWorkoutContext({ isTimerRunning: true, restTimerSeconds: 30, startRestTimer }) as ReturnType<typeof useWorkout>
      );
      rerender(<RestTimerBar />);
      expect(screen.getByText('00:30')).toBeTruthy();
      expect(screen.getByTestId('rest-timer-progress').getAttribute('data-color')).toBe('#FF9F0A');

      // Boundary 10 (10..30 -> amber #FF9F0A)
      mockedUseWorkout.mockReturnValue(
        buildWorkoutContext({ isTimerRunning: true, restTimerSeconds: 10, startRestTimer }) as ReturnType<typeof useWorkout>
      );
      rerender(<RestTimerBar />);
      expect(screen.getByText('00:10')).toBeTruthy();
      expect(screen.getByTestId('rest-timer-progress').getAttribute('data-color')).toBe('#FF9F0A');

      // Boundary 9 (< 10 -> rose #FF453A -> #FF9F0A)
      mockedUseWorkout.mockReturnValue(
        buildWorkoutContext({ isTimerRunning: true, restTimerSeconds: 9, startRestTimer }) as ReturnType<typeof useWorkout>
      );
      rerender(<RestTimerBar />);
      expect(screen.getByText('00:09')).toBeTruthy();
      expect(screen.getByTestId('rest-timer-progress').getAttribute('data-color')).toBe('#FF453A');

      // > 60 updates initialDuration via useEffect and triggers ±15s & reset
      mockedUseWorkout.mockReturnValue(
        buildWorkoutContext({ isTimerRunning: true, restTimerSeconds: 90, startRestTimer }) as ReturnType<typeof useWorkout>
      );
      rerender(<RestTimerBar />);
      expect(screen.getByText('01:30')).toBeTruthy();
      expect(screen.getByTestId('rest-timer-progress').getAttribute('data-color')).toBe('#30D158');

      fireEvent.click(screen.getByLabelText('Mais 15 segundos'));
      expect(startRestTimer).toHaveBeenCalledWith(105);

      fireEvent.click(screen.getByLabelText('Menos 15 segundos'));
      expect(startRestTimer).toHaveBeenCalledWith(75);

      fireEvent.click(screen.getByLabelText('Reiniciar descanso'));
      expect(startRestTimer).toHaveBeenCalledWith(60);
    });

    it('clamps RestTimerRing progress boundaries (-0.5, 0, 0.5, 1, 1.5)', () => {
      const circumference = 2 * Math.PI * 26;
      const { rerender, container } = render(
        <RestTimerRing progress={-0.5} startColor="#30D158" stopColor="#0A84FF" />
      );
      const getProgressOffset = () =>
        Number(container.querySelectorAll('circle')[1]?.getAttribute('data-stroke-dashoffset'));

      // Clamped to 0 -> full circumference offset
      expect(getProgressOffset()).toBeCloseTo(circumference, 5);

      rerender(<RestTimerRing progress={0} startColor="#30D158" stopColor="#0A84FF" />);
      expect(getProgressOffset()).toBeCloseTo(circumference, 5);

      rerender(<RestTimerRing progress={0.5} startColor="#FF9F0A" stopColor="#FFD60A" />);
      expect(getProgressOffset()).toBeCloseTo(circumference * 0.5, 5);

      rerender(<RestTimerRing progress={1} startColor="#FF9F0A" stopColor="#FFD60A" />);
      expect(getProgressOffset()).toBeCloseTo(0, 5);

      // Clamped to 1 -> 0 offset
      rerender(<RestTimerRing progress={1.5} startColor="#FF9F0A" stopColor="#FFD60A" />);
      expect(getProgressOffset()).toBeCloseTo(0, 5);
    });
  });

  describe('ExerciseTabList', () => {
    const mkLog = (id: string, exerciseName: string, setNumber: number): WorkoutSetLog => ({
      id,
      session_id: 's-1',
      exercise_name: exerciseName,
      set_number: setNumber,
      weight_kg: 50,
      reps: 10,
      created_at: '2026-11-28T10:00:00.000Z',
    });

    it('renders active vs inactive pills, 0/partial/done progress states, defaultSets fallback 4, and selection callback', () => {
      const onSelectExercise = jest.fn();
      const exercises: ExerciseDefinition[] = [
        { id: 'ex-a', name: 'Supino', defaultSets: 3, defaultReps: 10, targetMuscle: 'Peito' },
        { id: 'ex-b', name: 'Crucifixo', defaultSets: 3, defaultReps: 12, targetMuscle: 'Peito' },
        { id: '', name: 'Tríceps', defaultSets: 0, defaultReps: 12, targetMuscle: 'Tríceps' },
      ];
      const logs: WorkoutSetLog[] = [
        mkLog('l1', 'Supino', 1),
        mkLog('l2', 'Supino', 2),
        mkLog('l3', 'Supino', 3), // exact isDone (3/3)
        mkLog('l4', 'Crucifixo', 1), // partial (1/3)
        // Tríceps has 0 logs and defaultSets 0 -> fallback 4 (0/4)
      ];

      render(
        <ExerciseTabList
          exercises={exercises}
          activeExerciseIndex={1}
          currentSetLogs={logs}
          onSelectExercise={onSelectExercise}
        />
      );

      expect(screen.getByRole('button', { name: '1. Supino' })).toBeTruthy();
      expect(screen.getByRole('button', { name: '2. Crucifixo' })).toBeTruthy();
      expect(screen.getByText('3/3')).toBeTruthy();
      expect(screen.getByText('1/3')).toBeTruthy();
      expect(screen.getByText('0/4')).toBeTruthy();
      // Only Supino reached isDone -> exactly 1 Check icon rendered
      expect(screen.getAllByTestId('lucide-check')).toHaveLength(1);

      fireEvent.click(screen.getByRole('button', { name: '3. Tríceps' }));
      expect(onSelectExercise).toHaveBeenCalledWith(2);
    });

    it('handles empty exercises array without error', () => {
      const { container } = render(
        <ExerciseTabList
          exercises={[]}
          activeExerciseIndex={0}
          currentSetLogs={[]}
          onSelectExercise={jest.fn()}
        />
      );
      expect(container).toBeTruthy();
    });
  });

  describe('ActiveExerciseTable', () => {
    const baseExercise: ExerciseDefinition = {
      id: 'ex-t1',
      name: 'Remada Curvada',
      defaultSets: 2,
      defaultReps: 10,
      targetMuscle: 'Costas',
    };

    it('renders empty state, hides null lastHistoryText, and falls back to defaultSets 4 when defaultSets is 0', () => {
      const { container } = render(
        <ActiveExerciseTable
          currentExercise={{ ...baseExercise, defaultSets: 0 }}
          logsForCurrentExercise={[]}
          lastHistoryText={null}
        />
      );

      expect(screen.getByText('0/4 séries')).toBeTruthy();
      expect(screen.getByText('Nenhuma série registrada ainda neste exercício.')).toBeTruthy();
      expect(screen.queryByText(/Último treino|Padrão da Ficha/)).toBeNull();
      expect(container.querySelector('[style*="width: 0%"]')).toBeTruthy();
    });

    it('renders lastHistoryText, set rows with PR true vs false, and done 100% state', () => {
      const logs: WorkoutSetLog[] = [
        {
          id: 'log-1',
          session_id: 's-1',
          exercise_name: 'Remada Curvada',
          set_number: 1,
          weight_kg: 70,
          reps: 10,
          is_pr: false,
          created_at: '2026-11-28T10:00:00.000Z',
        },
        {
          id: 'log-2',
          session_id: 's-1',
          exercise_name: 'Remada Curvada',
          set_number: 2,
          weight_kg: 80,
          reps: 8,
          is_pr: true,
          created_at: '2026-11-28T10:02:00.000Z',
        },
      ];

      const { container } = render(
        <ActiveExerciseTable
          currentExercise={baseExercise}
          logsForCurrentExercise={logs}
          lastHistoryText="Último treino: 70kg x 10 reps"
        />
      );

      expect(screen.getByText('Último treino: 70kg x 10 reps')).toBeTruthy();
      expect(screen.getByText('2/2 séries')).toBeTruthy();
      expect(container.querySelector('[style*="width: 100%"]')).toBeTruthy();
      expect(screen.queryByText('Nenhuma série registrada ainda neste exercício.')).toBeNull();
      expect(screen.getByText('1')).toBeTruthy();
      expect(screen.getByTestId('set-row-log-1').textContent).toContain('70 kg10');
      expect(screen.getByText('2')).toBeTruthy();
      expect(screen.getByTestId('set-row-log-2').textContent).toContain('80 kg8');
      // Sem treino anterior salvo, a coluna "Anterior" mostra traço.
      expect(screen.getByTestId('set-row-previous-log-1').textContent).toBe('—');
      expect(screen.getAllByText('PR')).toHaveLength(1);
    });
  });

  describe('SetRegisterForm', () => {
    const exercise: ExerciseDefinition = {
      id: 'ex-f1',
      name: 'Desenvolvimento',
      defaultSets: 3,
      defaultReps: 10,
      targetMuscle: 'Ombro',
    };

    it('handles defaultSets fallback 4 and currentSetsCount boundaries (x-1, x, x+1)', () => {
      const { rerender } = render(
        <SetRegisterForm
          currentExercise={{ ...exercise, defaultSets: 0 }}
          currentSetsCount={3}
          weightKg="20"
          reps="10"
          onChangeWeight={jest.fn()}
          onChangeReps={jest.fn()}
          onAddSet={jest.fn()}
          hasNextExercise={false}
        />
      );

      // x-1 (3 < 4): still in form state
      expect(screen.getByText('Série 4 de 4')).toBeTruthy();
      expect(screen.queryByText('Exercício Concluído!')).toBeNull();

      // x (4 === 4): completed state
      rerender(
        <SetRegisterForm
          currentExercise={{ ...exercise, defaultSets: 0 }}
          currentSetsCount={4}
          weightKg="20"
          reps="10"
          onChangeWeight={jest.fn()}
          onChangeReps={jest.fn()}
          onAddSet={jest.fn()}
          hasNextExercise={false}
        />
      );
      expect(screen.getByText('Exercício Concluído!')).toBeTruthy();
      expect(screen.getByText('Todas as 4 séries programadas foram executadas.')).toBeTruthy();

      // x+1 (5 > 4): remains in completed state with extra set option
      rerender(
        <SetRegisterForm
          currentExercise={{ ...exercise, defaultSets: 0 }}
          currentSetsCount={5}
          weightKg="20"
          reps="10"
          onChangeWeight={jest.fn()}
          onChangeReps={jest.fn()}
          onAddSet={jest.fn()}
          hasNextExercise={false}
        />
      );
      expect(screen.getByText('Série Extra (+10 pts)')).toBeTruthy();
    });

    it('hides Próximo Exercício when hasNextExercise is false or onNextExercise is undefined', () => {
      const { rerender } = render(
        <SetRegisterForm
          currentExercise={exercise}
          currentSetsCount={3}
          weightKg="20"
          reps="10"
          onChangeWeight={jest.fn()}
          onChangeReps={jest.fn()}
          onAddSet={jest.fn()}
          onNextExercise={jest.fn()}
          hasNextExercise={false}
        />
      );
      expect(screen.queryByText('Próximo Exercício')).toBeNull();

      rerender(
        <SetRegisterForm
          currentExercise={exercise}
          currentSetsCount={3}
          weightKg="20"
          reps="10"
          onChangeWeight={jest.fn()}
          onChangeReps={jest.fn()}
          onAddSet={jest.fn()}
          onNextExercise={undefined}
          hasNextExercise={true}
        />
      );
      expect(screen.queryByText('Próximo Exercício')).toBeNull();
    });

    it('uses internal stepWeightKg/stepReps fallback when onStepWeight/onStepReps are omitted and handles text inputs', () => {
      const onChangeWeight = jest.fn();
      const onChangeReps = jest.fn();

      render(
        <SetRegisterForm
          currentExercise={exercise}
          currentSetsCount={0}
          weightKg="20"
          reps="10"
          onChangeWeight={onChangeWeight}
          onChangeReps={onChangeReps}
          onAddSet={jest.fn()}
          hasNextExercise={false}
        />
      );

      fireEvent.click(screen.getByLabelText('Diminuir carga'));
      expect(onChangeWeight).toHaveBeenCalledWith('17,5');
      fireEvent.click(screen.getByLabelText('Aumentar carga'));
      expect(onChangeWeight).toHaveBeenCalledWith('22,5');

      fireEvent.click(screen.getByLabelText('Diminuir repetições'));
      expect(onChangeReps).toHaveBeenCalledWith('9');
      fireEvent.click(screen.getByLabelText('Aumentar repetições'));
      expect(onChangeReps).toHaveBeenCalledWith('11');

      fireEvent.change(screen.getByLabelText('Carga em kg'), { target: { value: '55' } });
      expect(onChangeWeight).toHaveBeenCalledWith('55');
      fireEvent.change(screen.getByLabelText('Repetições'), { target: { value: '12' } });
      expect(onChangeReps).toHaveBeenCalledWith('12');
    });

    it('catches Haptics.impactAsync rejection and synchronous throw gracefully without blocking onAddSet', async () => {
      const onAddSet = jest.fn();
      (Haptics.impactAsync as jest.Mock).mockRejectedValueOnce(new Error('haptics unavailable'));

      render(
        <SetRegisterForm
          currentExercise={exercise}
          currentSetsCount={0}
          weightKg="40"
          reps="10"
          onChangeWeight={jest.fn()}
          onChangeReps={jest.fn()}
          onAddSet={onAddSet}
          hasNextExercise={false}
        />
      );

      fireEvent.click(screen.getByText(/Concluir Série/i));
      await waitFor(() => {
        expect(onAddSet).toHaveBeenCalledTimes(1);
      });

      (Haptics.impactAsync as jest.Mock).mockImplementationOnce(() => {
        throw new Error('sync haptics error');
      });

      fireEvent.click(screen.getByText(/Concluir Série/i));
      expect(onAddSet).toHaveBeenCalledTimes(2);
    });
  });

  describe('WorkoutFinishModal', () => {
    it('renders nothing when visible is false and triggers onConfirm when visible is true', () => {
      const onConfirm = jest.fn();
      const { rerender } = render(
        <WorkoutFinishModal visible={false} earnedPoints={120} onConfirm={onConfirm} />
      );

      expect(screen.queryByText('Treino Concluído')).toBeNull();

      rerender(<WorkoutFinishModal visible={true} earnedPoints={120} onConfirm={onConfirm} />);
      expect(screen.getByText('Treino Concluído')).toBeTruthy();
      expect(screen.getByText('+120 Bro Points')).toBeTruthy();

      fireEvent.click(screen.getByText('Concluir & Salvar'));
      expect(onConfirm).toHaveBeenCalledTimes(1);
    });
  });

  describe('ActiveWorkoutScreen', () => {
    const baseSession: WorkoutSession = {
      id: 'sess-c1',
      user_id: 'user-1',
      routine_id: 'r-match-id',
      routine_name: 'Push Day',
      status: 'in_progress',
      current_exercise: 'Supino Inclinado',
      bro_points_earned: 20,
      started_at: '2026-11-28T10:00:00.000Z',
    };

    it('returns null when activeSession is null and modal is not open', () => {
      mockedUseWorkout.mockReturnValue(
        buildWorkoutContext({ activeSession: null }) as ReturnType<typeof useWorkout>
      );

      const { container } = render(<ActiveWorkoutScreen onFinish={jest.fn()} />);
      expect(container.innerHTML).toBe('');
    });

    it('resolves routine by routine_name fallback and falls back to single exercise with/without current_exercise', async () => {
      const namedRoutine: WorkoutRoutine = {
        id: 'r-other',
        title: 'Push Day',
        target_muscle: 'Peito',
        exercises: [
          { id: 'ex-n1', name: 'Supino Máquina', defaultSets: 3, defaultReps: 12, targetMuscle: 'Peito' },
        ],
      };

      // 1) Matched by routine_name when routine_id does not match
      mockedUseWorkout.mockReturnValue(
        buildWorkoutContext({
          activeSession: { ...baseSession, routine_id: 'non-existent' },
          routines: [namedRoutine],
        }) as ReturnType<typeof useWorkout>
      );

      const { rerender } = render(<ActiveWorkoutScreen onFinish={jest.fn()} />);
      await waitFor(() => {
        expect(screen.getByRole('button', { name: '1. Supino Máquina' })).toBeTruthy();
      });

      // 2) No routine match -> fallback single exercise using activeSession.current_exercise
      mockedUseWorkout.mockReturnValue(
        buildWorkoutContext({
          activeSession: { ...baseSession, routine_id: 'missing', routine_name: 'Treino Livre' },
          routines: [],
        }) as ReturnType<typeof useWorkout>
      );
      rerender(<ActiveWorkoutScreen onFinish={jest.fn()} />);
      await waitFor(() => {
        expect(screen.getByRole('button', { name: '1. Supino Inclinado' })).toBeTruthy();
      });

      // 3) No routine match and no current_exercise -> fallback 'Exercício Inicial'
      mockedUseWorkout.mockReturnValue(
        buildWorkoutContext({
          activeSession: {
            ...baseSession,
            routine_id: undefined,
            routine_name: '',
            current_exercise: undefined,
          },
          routines: [],
        }) as ReturnType<typeof useWorkout>
      );
      rerender(<ActiveWorkoutScreen onFinish={jest.fn()} />);
      await waitFor(() => {
        expect(screen.getByRole('button', { name: '1. Exercício Inicial' })).toBeTruthy();
        expect(screen.getByText('Treino')).toBeTruthy();
      });
    });

    it('validates invalid weight/reps via Alert.alert and calls logSet on valid inputs', async () => {
      const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
      const logSet = jest.fn().mockResolvedValue(undefined);
      const routine: WorkoutRoutine = {
        id: 'r-match-id',
        title: 'Push Day',
        target_muscle: 'Peito',
        exercises: [
          { id: 'ex-1', name: 'Supino Reto', defaultSets: 3, defaultReps: 10, targetMuscle: 'Peito' },
        ],
      };

      mockedUseWorkout.mockReturnValue(
        buildWorkoutContext({
          activeSession: baseSession,
          routines: [routine],
          logSet,
        }) as ReturnType<typeof useWorkout>
      );

      render(<ActiveWorkoutScreen onFinish={jest.fn()} />);

      await waitFor(() => {
        expect(screen.getByText('Padrão da Ficha: 10 reps')).toBeTruthy();
      });

      // Invalid negative weight < 0
      fireEvent.change(screen.getByLabelText('Carga em kg'), { target: { value: '-5' } });
      fireEvent.click(screen.getByText(/Concluir Série/i));
      expect(alertSpy).toHaveBeenCalledWith('Atenção', 'Insira uma carga e repetições válidas!');
      expect(logSet).not.toHaveBeenCalled();

      // Bodyweight 0 kg is valid
      fireEvent.change(screen.getByLabelText('Carga em kg'), { target: { value: '0' } });
      fireEvent.click(screen.getByText(/Concluir Série/i));
      await waitFor(() => {
        expect(logSet).toHaveBeenCalledWith('Supino Reto', 0, 10);
      });
      logSet.mockClear();

      // Invalid reps <= 0 (non-numeric)
      fireEvent.change(screen.getByLabelText('Carga em kg'), { target: { value: '50' } });
      fireEvent.change(screen.getByLabelText('Repetições'), { target: { value: 'abc' } });
      fireEvent.click(screen.getByText(/Concluir Série/i));
      expect(alertSpy).toHaveBeenCalledTimes(2);
      expect(logSet).not.toHaveBeenCalled();

      // Valid weight & reps -> calls logSet
      fireEvent.change(screen.getByLabelText('Carga em kg'), { target: { value: '42.5' } });
      fireEvent.change(screen.getByLabelText('Repetições'), { target: { value: '8' } });
      fireEvent.click(screen.getByText(/Concluir Série/i));

      await waitFor(() => {
        expect(logSet).toHaveBeenCalledWith('Supino Reto', 42.5, 8);
      });
    });

    it('advances via Próximo Exercício and keeps finish modal visible even if activeSession clears on finishWorkout', async () => {
      const finishWorkout = jest.fn().mockResolvedValue({ broPointsEarned: 210 });
      const onFinish = jest.fn();
      const routine: WorkoutRoutine = {
        id: 'r-match-id',
        title: 'Push Day',
        target_muscle: 'Peito',
        exercises: [
          { id: 'ex-1', name: 'Supino Reto', defaultSets: 1, defaultReps: 10, targetMuscle: 'Peito' },
          { id: 'ex-2', name: 'Crucifixo', defaultSets: 3, defaultReps: 12, targetMuscle: 'Peito' },
        ],
      };
      const logs: WorkoutSetLog[] = [
        {
          id: 'l-done',
          session_id: 'sess-c1',
          exercise_name: 'Supino Reto',
          set_number: 1,
          weight_kg: 60,
          reps: 10,
          created_at: '2026-11-28T10:00:00.000Z',
        },
      ];

      mockedUseWorkout.mockReturnValue(
        buildWorkoutContext({
          activeSession: baseSession,
          currentSetLogs: logs,
          routines: [routine],
          finishWorkout,
        }) as ReturnType<typeof useWorkout>
      );

      const { rerender } = render(<ActiveWorkoutScreen onFinish={onFinish} />);

      await waitFor(() => {
        expect(screen.getByText('Próximo Exercício')).toBeTruthy();
        expect(screen.getByText('Padrão da Ficha: 10 reps')).toBeTruthy();
      });

      fireEvent.click(screen.getByText('Próximo Exercício'));
      await waitFor(() => {
        expect(screen.getByText('0/3 séries')).toBeTruthy();
        expect(screen.getByText('Padrão da Ficha: 12 reps')).toBeTruthy();
      });

      fireEvent.click(screen.getByText('Finalizar'));
      await waitFor(() => {
        expect(finishWorkout).toHaveBeenCalledTimes(1);
        expect(screen.getByText('+210 Bro Points')).toBeTruthy();
      });

      // Even if activeSession becomes null after finishWorkout, finishModalVisible keeps screen mounted
      mockedUseWorkout.mockReturnValue(
        buildWorkoutContext({
          activeSession: null,
          routines: [routine],
          finishWorkout,
        }) as ReturnType<typeof useWorkout>
      );
      rerender(<ActiveWorkoutScreen onFinish={onFinish} />);
      expect(screen.getByText('+210 Bro Points')).toBeTruthy();

      fireEvent.click(screen.getByText('Concluir & Salvar'));
      expect(onFinish).toHaveBeenCalledTimes(1);
    });

    it('clamps safeIndex when routines shrink below selectedIndex', async () => {
      const twoExRoutine: WorkoutRoutine = {
        id: 'r-shrink',
        title: 'Full Body',
        target_muscle: 'Geral',
        exercises: [
          { id: 'ex-1', name: 'Agachamento', defaultSets: 3, defaultReps: 10, targetMuscle: 'Pernas' },
          { id: 'ex-2', name: 'Leg Press', defaultSets: 3, defaultReps: 12, targetMuscle: 'Pernas' },
        ],
      };
      const oneExRoutine: WorkoutRoutine = {
        ...twoExRoutine,
        exercises: [twoExRoutine.exercises[0]],
      };

      mockedUseWorkout.mockReturnValue(
        buildWorkoutContext({
          activeSession: { ...baseSession, routine_id: 'r-shrink' },
          routines: [twoExRoutine],
        }) as ReturnType<typeof useWorkout>
      );

      const { rerender } = render(<ActiveWorkoutScreen onFinish={jest.fn()} />);
      await waitFor(() => {
        expect(screen.getByText('Padrão da Ficha: 10 reps')).toBeTruthy();
      });

      fireEvent.click(screen.getByRole('button', { name: '2. Leg Press' }));
      await waitFor(() => {
        expect(screen.getByText('Padrão da Ficha: 12 reps')).toBeTruthy();
      });

      // Shrink routine to 1 exercise -> safeIndex clamps from 1 down to 0
      mockedUseWorkout.mockReturnValue(
        buildWorkoutContext({
          activeSession: { ...baseSession, routine_id: 'r-shrink' },
          routines: [oneExRoutine],
        }) as ReturnType<typeof useWorkout>
      );
      rerender(<ActiveWorkoutScreen onFinish={jest.fn()} />);
      await waitFor(() => {
        expect(screen.getByRole('button', { name: '1. Agachamento' })).toBeTruthy();
        expect(screen.getByText('Padrão da Ficha: 10 reps')).toBeTruthy();
      });
    });
  });
});
