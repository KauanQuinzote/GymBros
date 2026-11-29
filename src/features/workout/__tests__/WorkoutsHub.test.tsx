/**
 * @jest-environment jsdom
 */
import React from 'react';
import { Alert } from 'react-native';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { WorkoutsScreen } from '../screens/WorkoutsScreen';
import { WorkoutsHero } from '../components/WorkoutsHero';
import { ActiveSessionResumeBanner } from '../components/ActiveSessionResumeBanner';
import { RoutineCard } from '../components/RoutineCard';
import { RoutineExerciseRow } from '../components/RoutineExerciseRow';
import { RoutineDetailModal } from '../components/RoutineDetailModal';
import { CreateRoutineModal } from '../components/CreateRoutineModal';
import { CreateExerciseModal } from '../components/CreateExerciseModal';
import { useWorkout } from '../context/WorkoutContext';
import { useAuth } from '../../auth/context/AuthContext';
import { ExerciseDefinition, WorkoutRoutine, WorkoutSession } from '../../../shared/types';

jest.mock('../services/restTimerFeedback', () => ({
  RestTimerFeedbackService: {
    playCompletionFeedback: jest.fn().mockResolvedValue(undefined),
  },
}));
jest.mock('../../communities', () => ({
  useCommunity: () => ({ memberIds: new Set(['user-1']) }),
}));
jest.mock('../context/WorkoutContext', () => ({
  useWorkout: jest.fn(),
}));
jest.mock('../../auth/context/AuthContext');
jest.mock('lucide-react-native', () => ({
  Flame: () => null,
  Award: () => null,
  LogOut: () => null,
  Plus: () => null,
  Zap: () => null,
  Play: () => null,
  Settings2: () => null,
  SlidersHorizontal: () => null,
  Edit3: () => null,
  Trash2: () => null,
  Check: () => null,
  X: () => null,
  Dumbbell: () => null,
  ChevronRight: () => null,
}));

const mockedUseWorkout = useWorkout as jest.MockedFunction<typeof useWorkout>;
const mockedUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;

const sampleRoutines: WorkoutRoutine[] = [
  {
    id: 'r-1',
    title: 'Push A',
    target_muscle: 'Peito e Ombro',
    created_by: 'user-1',
    exercises: [
      { id: 'ex-1', name: 'Supino Reto', defaultSets: 4, defaultReps: 10, targetMuscle: 'Peito' },
      { id: 'ex-2', name: 'Desenvolvimento', defaultSets: 3, defaultReps: 12, targetMuscle: 'Ombro' },
      { id: 'ex-3', name: 'Crucifixo', defaultSets: 3, defaultReps: 12, targetMuscle: 'Peito' },
      { id: 'ex-4', name: 'Tríceps Corda', defaultSets: 3, defaultReps: 15, targetMuscle: 'Tríceps' },
    ],
  },
  {
    id: 'r-2',
    title: 'Core Rápido',
    target_muscle: 'Abdômen',
    created_by: 'user-1',
    exercises: [],
  },
];

describe('Ticket 02: Workouts Hub UI (WorkoutsScreen)', () => {
  const mockStartWorkout = jest.fn().mockResolvedValue(undefined);
  const mockResumeWorkout = jest.fn();
  const mockAddRoutine = jest.fn().mockResolvedValue({
    id: 'r-new',
    title: 'Leg Day',
    target_muscle: 'Pernas',
    created_by: 'user-1',
    exercises: [],
  });
  const mockUpdateRoutine = jest.fn().mockResolvedValue(undefined);
  const mockDeleteRoutine = jest.fn().mockResolvedValue(undefined);
  const mockAddExerciseToRoutine = jest.fn().mockResolvedValue(undefined);
  const mockUpdateExerciseInRoutine = jest.fn().mockResolvedValue(undefined);
  const mockRemoveExerciseFromRoutine = jest.fn().mockResolvedValue(undefined);

  const setupMocks = (overrides: Record<string, unknown> = {}) => {
    mockedUseAuth.mockReturnValue({
      authUserId: null,
      signInWithEmail: jest.fn().mockResolvedValue(undefined),
      signUpWithEmail: jest.fn().mockResolvedValue(undefined),
      signOutAccount: jest.fn().mockResolvedValue(undefined),
      activeProfile: {
        id: 'user-1',
        name: 'Kauan',
        initials: 'KQ',
        avatar_color: '#0A84FF',
        pin_code: '1234',
        bro_points: 250,
        streak: 4,
      },
      partnerProfile: null,
      profiles: [],
      isPartnerOnline: false,
      partnerStatus: 'OFFLINE',
      onlineBros: [],
      loginWithPin: jest.fn(),
      logout: jest.fn(),
      addBroPoints: jest.fn(),
      incrementStreak: jest.fn(),
      registerProfile: jest.fn(),
      loadProfiles: jest.fn(),
      trackPresenceStatus: jest.fn(),
      setPresenceScope: jest.fn(),
      isLoading: false,
    });

    mockedUseWorkout.mockReturnValue({
      activeSession: null,
      partnerActiveSession: null,
      currentSetLogs: [],
      partnerSetLogs: [],
      routines: sampleRoutines,
      isSessionMinimized: false,
      startWorkout: mockStartWorkout,
      minimizeWorkout: jest.fn(),
      resumeWorkout: mockResumeWorkout,
      logSet: jest.fn(),
      finishWorkout: jest.fn(),
      cancelWorkout: jest.fn(),
      restTimerSeconds: 60,
      isTimerRunning: false,
      startRestTimer: jest.fn(),
      addRoutine: mockAddRoutine,
      updateRoutine: mockUpdateRoutine,
      deleteRoutine: mockDeleteRoutine,
      addExerciseToRoutine: mockAddExerciseToRoutine,
      updateExerciseInRoutine: mockUpdateExerciseInRoutine,
      removeExerciseFromRoutine: mockRemoveExerciseFromRoutine,
      getLastExerciseLog: jest.fn(),
      ...overrides,
    } as any);
  };

  beforeEach(() => {
    jest.clearAllMocks();
    setupMocks();
  });

  it('renders hero summary, routine cards with up to 3 exercises preview, overflow hint, and empty routine hint', () => {
    render(<WorkoutsScreen />);

    expect(screen.getByText('Treinos')).toBeTruthy();
    expect(screen.getByText('2 fichas · 13 séries')).toBeTruthy();
    expect(screen.getByText('Nova Ficha')).toBeTruthy();
    expect(screen.getByText('Treino Livre')).toBeTruthy();

    expect(screen.getByText('Push A')).toBeTruthy();
    expect(screen.getByText('Peito e Ombro')).toBeTruthy();
    expect(screen.getByText('4 exercícios · 13 séries')).toBeTruthy();
    expect(screen.getByText('Supino Reto')).toBeTruthy();
    expect(screen.getByText('4x10')).toBeTruthy();
    expect(screen.getByText('Desenvolvimento')).toBeTruthy();
    expect(screen.getByText('Crucifixo')).toBeTruthy();
    expect(screen.queryByText('Tríceps Corda')).toBeNull();
    expect(screen.getByText('+ 1 exercício')).toBeTruthy();

    expect(screen.getByText('Core Rápido')).toBeTruthy();
    expect(screen.getByText('Nenhum exercício adicionado')).toBeTruthy();
    expect(screen.queryByText('Treino em andamento')).toBeNull();
  });

  it('renders empty state when there are no routines', () => {
    setupMocks({ routines: [] });
    render(<WorkoutsScreen />);

    expect(screen.getByText('0 fichas · 0 séries')).toBeTruthy();
    expect(screen.getByText(/Nenhuma ficha criada/i)).toBeTruthy();
  });

  it('shows ActiveSessionResumeBanner when activeSession exists and calls resumeWorkout on Retomar', () => {
    const activeSession: WorkoutSession = {
      id: 'sess-1',
      user_id: 'user-1',
      routine_id: 'r-1',
      routine_name: 'Push A',
      status: 'in_progress',
      bro_points_earned: 85,
      started_at: new Date().toISOString(),
    };
    const onStartWorkout = jest.fn();
    setupMocks({ activeSession, isSessionMinimized: true });

    render(<WorkoutsScreen onStartWorkout={onStartWorkout} />);

    expect(screen.getByText('Treino em andamento')).toBeTruthy();
    expect(screen.getAllByText('Push A').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/85\s*pts/)).toBeTruthy();

    fireEvent.click(screen.getByText('Retomar'));
    expect(mockResumeWorkout).toHaveBeenCalledTimes(1);
    expect(onStartWorkout).toHaveBeenCalledTimes(1);
  });

  it('starts a free workout via createFreeWorkoutRoutine when Treino Livre is pressed', async () => {
    const onStartWorkout = jest.fn();
    render(<WorkoutsScreen onStartWorkout={onStartWorkout} />);

    fireEvent.click(screen.getByText('Treino Livre'));

    await waitFor(() => {
      expect(mockStartWorkout).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Treino Livre',
          target_muscle: 'Geral',
          created_by: 'user-1',
        })
      );
      expect(onStartWorkout).toHaveBeenCalledTimes(1);
    });
  });

  it('starts a routine workout when Iniciar Treino is pressed on a card', async () => {
    const onStartWorkout = jest.fn();
    render(<WorkoutsScreen onStartWorkout={onStartWorkout} />);

    const startButtons = screen.getAllByText('Iniciar Treino');
    fireEvent.click(startButtons[0]);

    await waitFor(() => {
      expect(mockStartWorkout).toHaveBeenCalledWith(sampleRoutines[0]);
      expect(onStartWorkout).toHaveBeenCalledTimes(1);
    });
  });

  it('opens CreateRoutineModal and creates a new routine', async () => {
    render(<WorkoutsScreen />);

    fireEvent.click(screen.getByText('Nova Ficha'));

    const titleInput = screen.getByPlaceholderText(/Push|Braço|Treino/i);
    const targetInput = screen.getByPlaceholderText(/Peito|Bíceps|Grupo/i);

    fireEvent.change(titleInput, { target: { value: 'Leg Day' } });
    fireEvent.change(targetInput, { target: { value: 'Pernas' } });
    fireEvent.click(screen.getByText('Criar Ficha'));

    await waitFor(() => {
      expect(mockAddRoutine).toHaveBeenCalledWith('Leg Day', 'Pernas');
    });
  });

  it('opens RoutineDetailModal to update routine, add exercise, inline-edit exercise, remove exercise, and delete routine', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    render(<WorkoutsScreen />);

    const manageButtons = screen.getAllByLabelText('Gerenciar ficha');
    fireEvent.click(manageButtons[0]);

    // Update routine title & target_muscle
    const editTitleInput = screen.getByDisplayValue('Push A');
    const editTargetInput = screen.getByDisplayValue('Peito e Ombro');
    fireEvent.change(editTitleInput, { target: { value: 'Push Pesado' } });
    fireEvent.change(editTargetInput, { target: { value: 'Peito' } });
    fireEvent.click(screen.getByText('Salvar Ficha'));

    await waitFor(() => {
      expect(mockUpdateRoutine).toHaveBeenCalledWith('r-1', {
        title: 'Push Pesado',
        target_muscle: 'Peito',
      });
    });

    // Inline edit first exercise
    fireEvent.click(screen.getByLabelText('Editar Supino Reto'));
    const exNameInput = screen.getByDisplayValue('Supino Reto');
    const exSetsInput = screen.getByDisplayValue('4');
    const exRepsInput = screen.getByDisplayValue('10');
    fireEvent.change(exNameInput, { target: { value: 'Supino Inclinado' } });
    fireEvent.change(exSetsInput, { target: { value: '5' } });
    fireEvent.change(exRepsInput, { target: { value: '8' } });
    fireEvent.click(screen.getByLabelText('Salvar exercício'));

    await waitFor(() => {
      expect(mockUpdateExerciseInRoutine).toHaveBeenCalledWith('r-1', 'ex-1', {
        name: 'Supino Inclinado',
        defaultSets: 5,
        defaultReps: 8,
      });
    });

    // Remove second exercise
    fireEvent.click(screen.getByLabelText('Remover Desenvolvimento'));
    await waitFor(() => {
      expect(mockRemoveExerciseFromRoutine).toHaveBeenCalledWith('r-1', 'ex-2');
    });

    // Add exercise via CreateExerciseModal
    fireEvent.click(screen.getByText('Adicionar Exercício'));
    const newExInput = screen.getByPlaceholderText(/Supino|Rosca|Exercício/i);
    fireEvent.change(newExInput, { target: { value: 'Elevação Lateral' } });
    fireEvent.click(screen.getByText('Salvar Exercício'));

    await waitFor(() => {
      expect(mockAddExerciseToRoutine).toHaveBeenCalledWith('r-1', 'Elevação Lateral', 4, 10, 'Peito e Ombro');
    });

    // Delete routine with ConfirmModal confirmation
    fireEvent.click(await screen.findByText('Excluir Ficha'));
    expect(screen.getByText('Deseja remover "Push A"?')).toBeTruthy();
    fireEvent.click(screen.getByText('Excluir'));

    await waitFor(() => {
      expect(mockDeleteRoutine).toHaveBeenCalledWith('r-1');
    });

    alertSpy.mockRestore();
  });
});

describe('[Cyclomatic Coverage] WorkoutsHub', () => {
  const buildExercise = (index: number, idOverride?: string): ExerciseDefinition => ({
    id: idOverride !== undefined ? idOverride : `ex-${index}`,
    name: `Exercício ${index}`,
    defaultSets: 3,
    defaultReps: 10,
    targetMuscle: 'Geral',
  });

  const buildRoutine = (exerciseCount: number, id = 'r-test'): WorkoutRoutine => ({
    id,
    title: 'Ficha Teste',
    target_muscle: 'Peito',
    created_by: 'user-1',
    exercises: Array.from({ length: exerciseCount }, (_, i) => buildExercise(i + 1)),
  });

  const setupHubMocks = (
    workoutOverrides: Record<string, unknown> = {},
    authOverrides: Record<string, unknown> = {}
  ) => {
    const mockStartWorkout = jest.fn().mockResolvedValue(undefined);
    const mockResumeWorkout = jest.fn();
    const mockAddRoutine = jest.fn().mockResolvedValue({
      id: 'r-created',
      title: 'Nova',
      target_muscle: 'Costas',
      created_by: 'user-1',
      exercises: [],
    });
    const mockUpdateRoutine = jest.fn().mockResolvedValue(undefined);
    const mockDeleteRoutine = jest.fn().mockResolvedValue(undefined);
    const mockAddExerciseToRoutine = jest.fn().mockResolvedValue(undefined);
    const mockUpdateExerciseInRoutine = jest.fn().mockResolvedValue(undefined);
    const mockRemoveExerciseFromRoutine = jest.fn().mockResolvedValue(undefined);

    mockedUseAuth.mockReturnValue({
      authUserId: null,
      signInWithEmail: jest.fn().mockResolvedValue(undefined),
      signUpWithEmail: jest.fn().mockResolvedValue(undefined),
      signOutAccount: jest.fn().mockResolvedValue(undefined),
      activeProfile: {
        id: 'user-1',
        name: 'Kauan',
        initials: 'KQ',
        avatar_color: '#0A84FF',
        pin_code: '1234',
        bro_points: 250,
        streak: 4,
      },
      partnerProfile: null,
      profiles: [],
      isPartnerOnline: false,
      partnerStatus: 'OFFLINE',
      onlineBros: [],
      loginWithPin: jest.fn(),
      logout: jest.fn(),
      addBroPoints: jest.fn(),
      incrementStreak: jest.fn(),
      registerProfile: jest.fn(),
      loadProfiles: jest.fn(),
      trackPresenceStatus: jest.fn(),
      setPresenceScope: jest.fn(),
      isLoading: false,
      ...authOverrides,
    });

    mockedUseWorkout.mockReturnValue({
      activeSession: null,
      partnerActiveSession: null,
      currentSetLogs: [],
      partnerSetLogs: [],
      routines: sampleRoutines,
      isSessionMinimized: false,
      startWorkout: mockStartWorkout,
      minimizeWorkout: jest.fn(),
      resumeWorkout: mockResumeWorkout,
      logSet: jest.fn(),
      finishWorkout: jest.fn(),
      cancelWorkout: jest.fn(),
      restTimerSeconds: 60,
      isTimerRunning: false,
      startRestTimer: jest.fn(),
      addRoutine: mockAddRoutine,
      updateRoutine: mockUpdateRoutine,
      deleteRoutine: mockDeleteRoutine,
      addExerciseToRoutine: mockAddExerciseToRoutine,
      updateExerciseInRoutine: mockUpdateExerciseInRoutine,
      removeExerciseFromRoutine: mockRemoveExerciseFromRoutine,
      getLastExerciseLog: jest.fn(),
      ...workoutOverrides,
    } as any);

    return {
      mockStartWorkout,
      mockResumeWorkout,
      mockAddRoutine,
      mockUpdateRoutine,
      mockDeleteRoutine,
      mockAddExerciseToRoutine,
      mockUpdateExerciseInRoutine,
      mockRemoveExerciseFromRoutine,
    };
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('WorkoutsHero', () => {
    it('renders zero summary (0 fichas · 0 séries) and triggers both action callbacks', () => {
      const onCreateRoutine = jest.fn();
      const onStartFreeWorkout = jest.fn();

      render(
        <WorkoutsHero
          routineCount={0}
          totalSetsCount={0}
          onCreateRoutine={onCreateRoutine}
          onStartFreeWorkout={onStartFreeWorkout}
        />
      );

      expect(screen.getByText('0 fichas · 0 séries')).toBeTruthy();

      fireEvent.click(screen.getByText('Nova Ficha'));
      fireEvent.click(screen.getByText('Treino Livre'));

      expect(onCreateRoutine).toHaveBeenCalledTimes(1);
      expect(onStartFreeWorkout).toHaveBeenCalledTimes(1);
    });

    it('renders unit boundary (1 fichas · 1 séries) safely with empty no-op callbacks', () => {
      render(
        <WorkoutsHero
          routineCount={1}
          totalSetsCount={1}
          onCreateRoutine={() => {}}
          onStartFreeWorkout={() => {}}
        />
      );

      expect(screen.getByText('1 fichas · 1 séries')).toBeTruthy();
      expect(() => fireEvent.click(screen.getByText('Nova Ficha'))).not.toThrow();
      expect(() => fireEvent.click(screen.getByText('Treino Livre'))).not.toThrow();
    });
  });

  describe('ActiveSessionResumeBanner', () => {
    it('displays 0 pts when bro_points_earned is 0 and positive points when > 0', () => {
      const onResume = jest.fn();
      const zeroPointsSession: WorkoutSession = {
        id: 'sess-zero',
        user_id: 'user-1',
        routine_id: 'r-1',
        routine_name: 'Treino Livre',
        status: 'in_progress',
        bro_points_earned: 0,
        started_at: '2026-11-28T10:00:00.000Z',
      };

      const { rerender } = render(
        <ActiveSessionResumeBanner session={zeroPointsSession} onResume={onResume} />
      );

      expect(screen.getByText('Treino em andamento')).toBeTruthy();
      expect(screen.getByText('Treino Livre')).toBeTruthy();
      expect(screen.getByText('0 pts')).toBeTruthy();

      rerender(
        <ActiveSessionResumeBanner
          session={{ ...zeroPointsSession, bro_points_earned: 120 }}
          onResume={onResume}
        />
      );

      expect(screen.getByText('120 pts')).toBeTruthy();
      fireEvent.click(screen.getByText('Retomar'));
      expect(onResume).toHaveBeenCalledTimes(1);
    });
  });

  describe('RoutineCard boundary analysis (0, 1, 3, 4, 5 exercises)', () => {
    it('shows empty placeholder and no overflow hint when routine has 0 exercises', () => {
      render(
        <RoutineCard
          routine={buildRoutine(0)}
          onManage={jest.fn()}
          onStartWorkout={jest.fn()}
        />
      );

      expect(screen.getByText('0 exercícios · 0 séries')).toBeTruthy();
      expect(screen.getByText('Nenhum exercício adicionado')).toBeTruthy();
      expect(screen.queryByText(/^\+ \d+ exercício/)).toBeNull();
    });

    it('renders 1 exercise without overflow hint (boundary: below 3)', () => {
      render(
        <RoutineCard
          routine={buildRoutine(1)}
          onManage={jest.fn()}
          onStartWorkout={jest.fn()}
        />
      );

      expect(screen.getByText('1 exercícios · 3 séries')).toBeTruthy();
      expect(screen.getByText('Exercício 1')).toBeTruthy();
      expect(screen.queryByText(/^\+ \d+ exercício/)).toBeNull();
    });

    it('renders exactly 3 exercises without overflow hint (boundary: 3)', () => {
      render(
        <RoutineCard
          routine={buildRoutine(3)}
          onManage={jest.fn()}
          onStartWorkout={jest.fn()}
        />
      );

      expect(screen.getByText('3 exercícios · 9 séries')).toBeTruthy();
      expect(screen.getByText('Exercício 1')).toBeTruthy();
      expect(screen.getByText('Exercício 2')).toBeTruthy();
      expect(screen.getByText('Exercício 3')).toBeTruthy();
      expect(screen.queryByText(/^\+ \d+ exercício/)).toBeNull();
    });

    it('renders 3 exercises and singular overflow hint "+ 1 exercício" when routine has 4 exercises (boundary: 3 + 1)', () => {
      render(
        <RoutineCard
          routine={buildRoutine(4)}
          onManage={jest.fn()}
          onStartWorkout={jest.fn()}
        />
      );

      expect(screen.getByText('4 exercícios · 12 séries')).toBeTruthy();
      expect(screen.getByText('Exercício 3')).toBeTruthy();
      expect(screen.queryByText('Exercício 4')).toBeNull();
      expect(screen.getByText('+ 1 exercício')).toBeTruthy();
    });

    it('renders plural overflow hint "+ 2 exercícios" when routine has 5 exercises (boundary: 3 + 2)', () => {
      render(
        <RoutineCard
          routine={buildRoutine(5)}
          onManage={jest.fn()}
          onStartWorkout={jest.fn()}
        />
      );

      expect(screen.getByText('5 exercícios · 15 séries')).toBeTruthy();
      expect(screen.queryByText('Exercício 4')).toBeNull();
      expect(screen.queryByText('Exercício 5')).toBeNull();
      expect(screen.getByText('+ 2 exercícios')).toBeTruthy();
    });

    it('falls back to array index key when exercise id is empty string and triggers card callbacks', () => {
      const onManage = jest.fn();
      const onStartWorkout = jest.fn();
      const routineWithEmptyIds: WorkoutRoutine = {
        id: 'r-empty-ids',
        title: 'Full Body',
        target_muscle: 'Corpo Todo',
        exercises: [buildExercise(1, ''), buildExercise(2, '')],
      };

      render(
        <RoutineCard
          routine={routineWithEmptyIds}
          onManage={onManage}
          onStartWorkout={onStartWorkout}
        />
      );

      fireEvent.click(screen.getByLabelText('Gerenciar ficha'));
      fireEvent.click(screen.getByText('Iniciar Treino'));

      expect(onManage).toHaveBeenCalledTimes(1);
      expect(onStartWorkout).toHaveBeenCalledTimes(1);
    });
  });

  describe('RoutineExerciseRow view/edit/cancel/fallback branches', () => {
    const baseExercise: ExerciseDefinition = {
      id: 'ex-row',
      name: 'Supino Reto',
      defaultSets: 4,
      defaultReps: 10,
      targetMuscle: 'Peito',
    };

    it('restores original values on cancel edit without calling onSave', () => {
      const onSave = jest.fn();
      const onRemove = jest.fn();

      render(<RoutineExerciseRow exercise={baseExercise} onSave={onSave} onRemove={onRemove} />);

      fireEvent.click(screen.getByLabelText('Editar Supino Reto'));
      fireEvent.change(screen.getByDisplayValue('Supino Reto'), { target: { value: 'Alterado' } });
      fireEvent.change(screen.getByDisplayValue('4'), { target: { value: '9' } });
      fireEvent.change(screen.getByDisplayValue('10'), { target: { value: '20' } });

      fireEvent.click(screen.getByLabelText('Cancelar edição'));

      expect(onSave).not.toHaveBeenCalled();
      expect(screen.getByText('Supino Reto')).toBeTruthy();
      expect(screen.getByText('4x10')).toBeTruthy();

      // Re-open edit mode to confirm internal state was reset to original exercise props
      fireEvent.click(screen.getByLabelText('Editar Supino Reto'));
      expect(screen.getByDisplayValue('Supino Reto')).toBeTruthy();
      expect(screen.getByDisplayValue('4')).toBeTruthy();
      expect(screen.getByDisplayValue('10')).toBeTruthy();
    });

    it('falls back to original name, defaultSets, and defaultReps when saved with whitespace/empty/zero/invalid inputs', () => {
      const onSave = jest.fn();

      render(<RoutineExerciseRow exercise={baseExercise} onSave={onSave} onRemove={jest.fn()} />);

      fireEvent.click(screen.getByLabelText('Editar Supino Reto'));
      fireEvent.change(screen.getByDisplayValue('Supino Reto'), { target: { value: '   ' } });
      fireEvent.change(screen.getByDisplayValue('4'), { target: { value: '0' } });
      fireEvent.change(screen.getByDisplayValue('10'), { target: { value: 'abc' } });

      fireEvent.click(screen.getByLabelText('Salvar exercício'));

      expect(onSave).toHaveBeenCalledWith({
        name: 'Supino Reto',
        defaultSets: 4,
        defaultReps: 10,
      });
    });

    it('clamps negative sets/reps to 1, trims name on save, and calls onRemove in view mode', () => {
      const onSave = jest.fn();
      const onRemove = jest.fn();

      render(<RoutineExerciseRow exercise={baseExercise} onSave={onSave} onRemove={onRemove} />);

      fireEvent.click(screen.getByLabelText('Editar Supino Reto'));
      fireEvent.change(screen.getByDisplayValue('Supino Reto'), { target: { value: '  Crucifixo  ' } });
      fireEvent.change(screen.getByDisplayValue('4'), { target: { value: '-3' } });
      fireEvent.change(screen.getByDisplayValue('10'), { target: { value: '-8' } });

      fireEvent.click(screen.getByLabelText('Salvar exercício'));

      expect(onSave).toHaveBeenCalledWith({
        name: 'Crucifixo',
        defaultSets: 1,
        defaultReps: 1,
      });

      fireEvent.click(screen.getByLabelText('Remover Supino Reto'));
      expect(onRemove).toHaveBeenCalledTimes(1);
    });
  });

  describe('RoutineDetailModal guards, validation fallback, and delete alert branches', () => {
    const routine = sampleRoutines[0];

    it('renders null when visible is false or routine is null', () => {
      const baseProps = {
        onClose: jest.fn(),
        onUpdateRoutine: jest.fn().mockResolvedValue(undefined),
        onDeleteRoutine: jest.fn().mockResolvedValue(undefined),
        onAddExercisePress: jest.fn(),
        onUpdateExercise: jest.fn().mockResolvedValue(undefined),
        onRemoveExercise: jest.fn().mockResolvedValue(undefined),
      };

      const { rerender } = render(
        <RoutineDetailModal visible={false} routine={routine} {...baseProps} />
      );
      expect(screen.queryByText('Gerenciar Ficha')).toBeNull();

      rerender(<RoutineDetailModal visible={true} routine={null} {...baseProps} />);
      expect(screen.queryByText('Gerenciar Ficha')).toBeNull();
    });

    it('falls back to original routine title/target when saved with whitespace and invokes close & add callbacks', async () => {
      const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
      const onClose = jest.fn();
      const onUpdateRoutine = jest.fn().mockResolvedValue(undefined);
      const onAddExercisePress = jest.fn();

      render(
        <RoutineDetailModal
          visible={true}
          routine={routine}
          onClose={onClose}
          onUpdateRoutine={onUpdateRoutine}
          onDeleteRoutine={jest.fn().mockResolvedValue(undefined)}
          onAddExercisePress={onAddExercisePress}
          onUpdateExercise={jest.fn().mockResolvedValue(undefined)}
          onRemoveExercise={jest.fn().mockResolvedValue(undefined)}
        />
      );

      fireEvent.change(screen.getByDisplayValue('Push A'), { target: { value: '   ' } });
      fireEvent.change(screen.getByDisplayValue('Peito e Ombro'), { target: { value: '  ' } });
      fireEvent.click(screen.getByText('Salvar Ficha'));

      await waitFor(() => {
        expect(onUpdateRoutine).toHaveBeenCalledWith('r-1', {
          title: 'Push A',
          target_muscle: 'Peito e Ombro',
        });
      });
      expect(alertSpy).not.toHaveBeenCalled();

      fireEvent.click(screen.getByText('Adicionar Exercício'));
      expect(onAddExercisePress).toHaveBeenCalledTimes(1);

      fireEvent.click(screen.getByLabelText('Fechar detalhes'));
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('does not delete routine when Cancelar is chosen in Alert.alert, and deletes when Excluir is chosen', async () => {
      const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
      const onDeleteRoutine = jest.fn().mockResolvedValue(undefined);

      render(
        <RoutineDetailModal
          visible={true}
          routine={routine}
          onClose={jest.fn()}
          onUpdateRoutine={jest.fn().mockResolvedValue(undefined)}
          onDeleteRoutine={onDeleteRoutine}
          onAddExercisePress={jest.fn()}
          onUpdateExercise={jest.fn().mockResolvedValue(undefined)}
          onRemoveExercise={jest.fn().mockResolvedValue(undefined)}
        />
      );

      fireEvent.click(screen.getByText('Excluir Ficha'));
      expect(screen.getByText('Deseja remover "Push A"?')).toBeTruthy();

      fireEvent.click(screen.getByText('Cancelar'));
      expect(onDeleteRoutine).not.toHaveBeenCalled();
      expect(screen.queryByText('Deseja remover "Push A"?')).toBeNull();

      fireEvent.click(screen.getByText('Excluir Ficha'));
      fireEvent.click(screen.getByText('Excluir'));
      await waitFor(() => {
        expect(onDeleteRoutine).toHaveBeenCalledWith('r-1');
      });
    });
  });

  describe('CreateRoutineModal & CreateExerciseModal validation, fallbacks & visibility guards', () => {
    it('CreateRoutineModal renders null when hidden, validates empty/partial fields via Alert.alert, resets on submit, and closes properly', async () => {
      const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
      const { mockAddRoutine } = setupHubMocks();

      const { rerender } = render(
        <CreateRoutineModal
          visible={false}
          title=""
          target=""
          onChangeTitle={jest.fn()}
          onChangeTarget={jest.fn()}
          onClose={jest.fn()}
          onSubmit={jest.fn()}
        />
      );
      expect(screen.queryByText('Criar Ficha')).toBeNull();

      rerender(<WorkoutsScreen />);

      fireEvent.click(screen.getByText('Nova Ficha'));
      expect(screen.getByText('Criar Ficha')).toBeTruthy();

      // 1) Both empty
      fireEvent.click(screen.getByText('Criar Ficha'));
      expect(alertSpy).toHaveBeenCalledTimes(1);
      expect(mockAddRoutine).not.toHaveBeenCalled();

      // 2) Title filled, target whitespace-only
      fireEvent.change(screen.getByPlaceholderText('Ex: Push A'), { target: { value: 'Pull B' } });
      fireEvent.change(screen.getByPlaceholderText('Ex: Peito e Ombro'), { target: { value: '   ' } });
      fireEvent.click(screen.getByText('Criar Ficha'));
      expect(alertSpy).toHaveBeenCalledTimes(2);
      expect(mockAddRoutine).not.toHaveBeenCalled();

      // 3) Title whitespace-only, target filled
      fireEvent.change(screen.getByPlaceholderText('Ex: Push A'), { target: { value: '  ' } });
      fireEvent.change(screen.getByPlaceholderText('Ex: Peito e Ombro'), { target: { value: 'Costas' } });
      fireEvent.click(screen.getByText('Criar Ficha'));
      expect(alertSpy).toHaveBeenCalledTimes(3);
      expect(mockAddRoutine).not.toHaveBeenCalled();

      // 4) Close modal without submitting
      fireEvent.click(screen.getByLabelText('Fechar nova ficha'));
      expect(screen.queryByText('Criar Ficha')).toBeNull();

      // 5) Reopen, fill valid trimmed values, submit -> resets fields and closes
      fireEvent.click(screen.getByText('Nova Ficha'));
      fireEvent.change(screen.getByPlaceholderText('Ex: Push A'), { target: { value: '  Pull B  ' } });
      fireEvent.change(screen.getByPlaceholderText('Ex: Peito e Ombro'), { target: { value: '  Costas  ' } });
      fireEvent.click(screen.getByText('Criar Ficha'));

      await waitFor(() => {
        expect(mockAddRoutine).toHaveBeenCalledWith('Pull B', 'Costas');
        expect(screen.queryByText('Criar Ficha')).toBeNull();
      });

      // Reopen to ensure inputs were reset to empty strings
      fireEvent.click(screen.getByText('Nova Ficha'));
      expect((screen.getByPlaceholderText('Ex: Push A') as HTMLInputElement).value).toBe('');
      expect((screen.getByPlaceholderText('Ex: Peito e Ombro') as HTMLInputElement).value).toBe('');
    });

    it('CreateExerciseModal renders null when hidden, omits routineTitle when undefined, validates empty name, and applies 4/10 fallbacks and clamp >= 1', async () => {
      const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
      const { mockAddExerciseToRoutine } = setupHubMocks();

      const { rerender } = render(
        <CreateExerciseModal
          visible={false}
          routineTitle="Push A"
          exName=""
          exSets="4"
          exReps="10"
          onChangeName={jest.fn()}
          onChangeSets={jest.fn()}
          onChangeReps={jest.fn()}
          onClose={jest.fn()}
          onSubmit={jest.fn()}
        />
      );
      expect(screen.queryByText('Novo Exercício')).toBeNull();

      // Visible without routineTitle
      rerender(
        <CreateExerciseModal
          visible={true}
          exName=""
          exSets="4"
          exReps="10"
          onChangeName={jest.fn()}
          onChangeSets={jest.fn()}
          onChangeReps={jest.fn()}
          onClose={jest.fn()}
          onSubmit={jest.fn()}
        />
      );
      expect(screen.getByText('Novo Exercício')).toBeTruthy();
      expect(screen.queryByText('Push A')).toBeNull();

      // Full flow through WorkoutsScreen
      rerender(<WorkoutsScreen />);
      fireEvent.click(screen.getAllByLabelText('Gerenciar ficha')[0]);
      fireEvent.click(screen.getByText('Adicionar Exercício'));

      // Detail modal hides while CreateExerciseModal is open
      expect(screen.queryByText('Gerenciar Ficha')).toBeNull();
      expect(screen.getByText('Novo Exercício')).toBeTruthy();

      // Empty / whitespace name triggers Alert.alert
      fireEvent.change(screen.getByPlaceholderText('Ex: Supino Reto'), { target: { value: '   ' } });
      fireEvent.click(screen.getByText('Salvar Exercício'));
      expect(alertSpy).toHaveBeenCalledWith('Campo Obrigatório', 'Informe o nome do exercício.');
      expect(mockAddExerciseToRoutine).not.toHaveBeenCalled();

      // Invalid / zero sets and reps fallback to 4 and 10
      fireEvent.change(screen.getByPlaceholderText('Ex: Supino Reto'), { target: { value: '  Paralelas  ' } });
      fireEvent.change(screen.getByDisplayValue('4'), { target: { value: 'abc' } });
      fireEvent.change(screen.getByDisplayValue('10'), { target: { value: '0' } });
      fireEvent.click(screen.getByText('Salvar Exercício'));

      await waitFor(() => {
        expect(mockAddExerciseToRoutine).toHaveBeenCalledWith(
          'r-1',
          'Paralelas',
          4,
          10,
          'Peito e Ombro'
        );
      });

      // Detail modal becomes visible again after closing/submitting CreateExerciseModal
      await waitFor(() => {
        expect(screen.getByText('Gerenciar Ficha')).toBeTruthy();
      });

      // Reopen to test negative clamping to 1 and close button
      fireEvent.click(screen.getByText('Adicionar Exercício'));
      fireEvent.change(screen.getByPlaceholderText('Ex: Supino Reto'), { target: { value: 'Tríceps Testa' } });
      fireEvent.change(screen.getByDisplayValue('4'), { target: { value: '-2' } });
      fireEvent.change(screen.getByDisplayValue('10'), { target: { value: '-5' } });
      fireEvent.click(screen.getByText('Salvar Exercício'));

      await waitFor(() => {
        expect(mockAddExerciseToRoutine).toHaveBeenCalledWith(
          'r-1',
          'Tríceps Testa',
          1,
          1,
          'Peito e Ombro'
        );
      });

      // Close CreateExerciseModal manually restores RoutineDetailModal without submitting
      await waitFor(() => {
        expect(screen.getByText('Gerenciar Ficha')).toBeTruthy();
      });
      fireEvent.click(screen.getByText('Adicionar Exercício'));
      fireEvent.click(screen.getByLabelText('Fechar novo exercício'));
      expect(screen.queryByText('Novo Exercício')).toBeNull();
      expect(screen.getByText('Gerenciar Ficha')).toBeTruthy();
    });

    it('guards handleAddExercise as a no-op when selectedRoutine disappears while CreateExerciseModal is open', async () => {
      const { mockAddExerciseToRoutine } = setupHubMocks();
      const { rerender } = render(<WorkoutsScreen />);

      fireEvent.click(screen.getAllByLabelText('Gerenciar ficha')[0]);
      fireEvent.click(screen.getByText('Adicionar Exercício'));

      // Simulate routines becoming empty externally while modal is open
      setupHubMocks({ routines: [], addExerciseToRoutine: mockAddExerciseToRoutine });
      rerender(<WorkoutsScreen />);

      fireEvent.change(screen.getByPlaceholderText('Ex: Supino Reto'), { target: { value: 'Supino' } });
      fireEvent.click(screen.getByText('Salvar Exercício'));

      await waitFor(() => {
        expect(mockAddExerciseToRoutine).not.toHaveBeenCalled();
      });
    });
  });

  describe('WorkoutsScreen & useWorkoutsHub optional callbacks and nullish profile', () => {
    it('starts Free Workout with created_by undefined when activeProfile is null and omits onStartWorkout safely', async () => {
      const activeSession: WorkoutSession = {
        id: 'sess-null-cb',
        user_id: 'user-1',
        routine_id: 'r-1',
        routine_name: 'Push A',
        status: 'in_progress',
        bro_points_earned: 0,
        started_at: '2026-11-28T10:00:00.000Z',
      };
      const { mockStartWorkout, mockResumeWorkout } = setupHubMocks(
        { activeSession, isSessionMinimized: true },
        { activeProfile: null }
      );

      render(<WorkoutsScreen />);

      fireEvent.click(screen.getByText('Treino Livre'));
      await waitFor(() => {
        expect(mockStartWorkout).toHaveBeenCalledWith(
          expect.objectContaining({
            title: 'Treino Livre',
            target_muscle: 'Geral',
            created_by: undefined,
          })
        );
      });

      fireEvent.click(screen.getAllByText('Iniciar Treino')[0]);
      await waitFor(() => {
        expect(mockStartWorkout).toHaveBeenCalledWith(sampleRoutines[0]);
      });

      fireEvent.click(screen.getByText('Retomar'));
      expect(mockResumeWorkout).toHaveBeenCalledTimes(1);
    });

    it('closes RoutineDetailModal and clears selectedRoutineId on close and after deleting routine', async () => {
      const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
      const { mockDeleteRoutine } = setupHubMocks();

      render(<WorkoutsScreen />);

      // Open and close detail modal
      fireEvent.click(screen.getAllByLabelText('Gerenciar ficha')[0]);
      expect(screen.getByText('Gerenciar Ficha')).toBeTruthy();
      fireEvent.click(screen.getByLabelText('Fechar detalhes'));
      expect(screen.queryByText('Gerenciar Ficha')).toBeNull();

      // Reopen and confirm delete -> clears selectedRoutineId and closes detail modal
      fireEvent.click(screen.getAllByLabelText('Gerenciar ficha')[0]);
      fireEvent.click(screen.getByText('Excluir Ficha'));
      fireEvent.click(screen.getByText('Excluir'));

      await waitFor(() => {
        expect(mockDeleteRoutine).toHaveBeenCalledWith('r-1');
        expect(screen.queryByText('Gerenciar Ficha')).toBeNull();
      });
    });
  });
});
