/**
 * @jest-environment jsdom
 */
import React from 'react';
import { renderHook, act, waitFor } from '@testing-library/react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { WorkoutProvider, useWorkout } from '../context/WorkoutContext';
import { LocalStorageService } from '../../../shared/services/storage';
import { NotificationService } from '../../../shared/services/notifications';
import { useAuth } from '../../auth/context/AuthContext';
import { WorkoutRoutine } from '../../../shared/types';

const memoryStore: Record<string, string> = {};

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async (key: string) => (key in memoryStore ? memoryStore[key] : null)),
  setItem: jest.fn(async (key: string, value: string) => {
    memoryStore[key] = value;
  }),
  removeItem: jest.fn(async (key: string) => {
    delete memoryStore[key];
  }),
  clear: jest.fn(async () => {
    Object.keys(memoryStore).forEach((k) => delete memoryStore[k]);
  }),
}));

jest.mock('../services/restTimerFeedback', () => ({
  RestTimerFeedbackService: {
    playCompletionFeedback: jest.fn().mockResolvedValue(undefined),
  },
}));

jest.mock('../../communities', () => ({
  useCommunity: () => ({ memberIds: new Set(['user-1']) }),
}));

jest.mock('../../../shared/services/notifications', () => ({
  NotificationService: {
    init: jest.fn(),
    notifyWorkoutStarted: jest.fn(),
  },
}));

const mockSupabaseState: { configured: boolean; client: unknown } = {
  configured: false,
  client: null,
};

jest.mock('../../../shared/services/supabaseClient', () => ({
  get isSupabaseConfigured() {
    return mockSupabaseState.configured;
  },
  get supabase() {
    return mockSupabaseState.client;
  },
}));

const stableAuthValue = {
  activeProfile: {
    id: 'user-1',
    name: 'Kauan',
    initials: 'KQ',
    avatar_color: '#0A84FF',
    pin_code: '1234',
    bro_points: 100,
    streak: 1,
  },
  partnerProfile: null,
  profiles: [{ id: 'user-1', name: 'Kauan' }],
  trackPresenceStatus: jest.fn().mockResolvedValue(undefined),
  addBroPoints: jest.fn().mockResolvedValue(undefined),
  incrementStreak: jest.fn().mockResolvedValue(undefined),
};

jest.mock('../../auth/context/AuthContext', () => ({
  useAuth: jest.fn(() => stableAuthValue),
}));

describe('Slice 1B: LocalStorageService.deleteRoutine & WorkoutContext CRUD + Minimize/Resume', () => {
  const sampleRoutines: WorkoutRoutine[] = [
    {
      id: 'routine-1',
      title: 'Peito e Tríceps',
      target_muscle: 'Peito',
      created_by: 'user-1',
      exercises: [
        {
          id: 'ex-1',
          name: 'Supino Reto',
          defaultSets: 4,
          defaultReps: 10,
          targetMuscle: 'Peito',
        },
        {
          id: 'ex-2',
          name: 'Tríceps Pulley',
          defaultSets: 3,
          defaultReps: 12,
          targetMuscle: 'Tríceps',
        },
      ],
    },
    {
      id: 'routine-2',
      title: 'Costas e Bíceps',
      target_muscle: 'Costas',
      created_by: 'user-1',
      exercises: [
        {
          id: 'ex-3',
          name: 'Puxada Frontal',
          defaultSets: 4,
          defaultReps: 10,
          targetMuscle: 'Costas',
        },
      ],
    },
  ];

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <WorkoutProvider>{children}</WorkoutProvider>
  );

  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
  });

  describe('LocalStorageService.deleteRoutine', () => {
    it('removes only the matching routine from @mybroth_routines', async () => {
      await LocalStorageService.saveRoutines(sampleRoutines);

      await (LocalStorageService as unknown as { deleteRoutine: (id: string) => Promise<void> }).deleteRoutine(
        'routine-1'
      );

      const remaining = await LocalStorageService.getRoutines();
      expect(remaining).toHaveLength(1);
      expect(remaining[0].id).toBe('routine-2');
    });
  });

  describe('WorkoutContext minimize & resume session', () => {
    it('minimizes only when activeSession exists and resumes properly', async () => {
      await LocalStorageService.saveRoutines(sampleRoutines);
      const { result } = renderHook(() => useWorkout(), { wrapper });

      await waitFor(() => {
        expect(result.current.routines).toHaveLength(2);
      });

      expect(result.current.isSessionMinimized).toBe(false);

      // Should not minimize without an activeSession
      act(() => {
        result.current.minimizeWorkout();
      });
      expect(result.current.isSessionMinimized).toBe(false);

      // Start workout, then minimize and resume
      await act(async () => {
        await result.current.startWorkout(sampleRoutines[0]);
      });

      act(() => {
        result.current.minimizeWorkout();
      });
      expect(result.current.isSessionMinimized).toBe(true);

      act(() => {
        result.current.resumeWorkout();
      });
      expect(result.current.isSessionMinimized).toBe(false);
    });

    it('resets isSessionMinimized to false on finishWorkout, cancelWorkout, and startWorkout', async () => {
      await LocalStorageService.saveRoutines(sampleRoutines);
      const { result } = renderHook(() => useWorkout(), { wrapper });

      await waitFor(() => {
        expect(result.current.routines).toHaveLength(2);
      });

      // Reset on finishWorkout
      await act(async () => {
        await result.current.startWorkout(sampleRoutines[0]);
      });
      act(() => {
        result.current.minimizeWorkout();
      });
      expect(result.current.isSessionMinimized).toBe(true);

      await act(async () => {
        await result.current.finishWorkout();
      });
      expect(result.current.isSessionMinimized).toBe(false);

      // Reset on cancelWorkout
      await act(async () => {
        await result.current.startWorkout(sampleRoutines[0]);
      });
      act(() => {
        result.current.minimizeWorkout();
      });
      expect(result.current.isSessionMinimized).toBe(true);

      await act(async () => {
        await result.current.cancelWorkout();
      });
      expect(result.current.isSessionMinimized).toBe(false);

      // Reset on startWorkout while minimized
      await act(async () => {
        await result.current.startWorkout(sampleRoutines[0]);
      });
      act(() => {
        result.current.minimizeWorkout();
      });
      expect(result.current.isSessionMinimized).toBe(true);

      await act(async () => {
        await result.current.startWorkout(sampleRoutines[1]);
      });
      expect(result.current.isSessionMinimized).toBe(false);
    });
  });

  describe('WorkoutContext Routine & Exercise CRUD', () => {
    it('updates routine title and target_muscle in state and LocalStorageService', async () => {
      await LocalStorageService.saveRoutines(sampleRoutines);
      const { result } = renderHook(() => useWorkout(), { wrapper });

      await waitFor(() => {
        expect(result.current.routines).toHaveLength(2);
      });

      await act(async () => {
        await result.current.updateRoutine('routine-1', {
          title: 'Upper Push',
          target_muscle: 'Peito e Ombros',
        });
      });

      const updated = result.current.routines.find((r) => r.id === 'routine-1');
      expect(updated?.title).toBe('Upper Push');
      expect(updated?.target_muscle).toBe('Peito e Ombros');

      const stored = await LocalStorageService.getRoutines('user-1');
      expect(stored.find((r) => r.id === 'routine-1')?.title).toBe('Upper Push');
      expect(stored.find((r) => r.id === 'routine-1')?.target_muscle).toBe('Peito e Ombros');
    });

    it('deletes a routine from state and LocalStorageService', async () => {
      await LocalStorageService.saveRoutines(sampleRoutines);
      const { result } = renderHook(() => useWorkout(), { wrapper });

      await waitFor(() => {
        expect(result.current.routines).toHaveLength(2);
      });

      await act(async () => {
        await result.current.deleteRoutine('routine-1');
      });

      expect(result.current.routines).toHaveLength(1);
      expect(result.current.routines[0].id).toBe('routine-2');

      const stored = await LocalStorageService.getRoutines('user-1');
      expect(stored).toHaveLength(1);
      expect(stored[0].id).toBe('routine-2');
    });

    it('updates an exercise inside a routine and persists to LocalStorageService', async () => {
      await LocalStorageService.saveRoutines(sampleRoutines);
      const { result } = renderHook(() => useWorkout(), { wrapper });

      await waitFor(() => {
        expect(result.current.routines).toHaveLength(2);
      });

      await act(async () => {
        await result.current.updateExerciseInRoutine('routine-1', 'ex-1', {
          name: 'Supino Inclinado',
          defaultSets: 5,
          defaultReps: 8,
        });
      });

      const routine = result.current.routines.find((r) => r.id === 'routine-1');
      const exercise = routine?.exercises.find((e) => e.id === 'ex-1');
      expect(exercise).toEqual({
        id: 'ex-1',
        name: 'Supino Inclinado',
        defaultSets: 5,
        defaultReps: 8,
        targetMuscle: 'Peito',
      });

      const stored = await LocalStorageService.getRoutines('user-1');
      const storedExercise = stored
        .find((r) => r.id === 'routine-1')
        ?.exercises.find((e) => e.id === 'ex-1');
      expect(storedExercise?.name).toBe('Supino Inclinado');
      expect(storedExercise?.defaultSets).toBe(5);
    });

    it('removes an exercise from a routine and persists to LocalStorageService', async () => {
      await LocalStorageService.saveRoutines(sampleRoutines);
      const { result } = renderHook(() => useWorkout(), { wrapper });

      await waitFor(() => {
        expect(result.current.routines).toHaveLength(2);
      });

      await act(async () => {
        await result.current.removeExerciseFromRoutine('routine-1', 'ex-1');
      });

      const routine = result.current.routines.find((r) => r.id === 'routine-1');
      expect(routine?.exercises).toHaveLength(1);
      expect(routine?.exercises[0].id).toBe('ex-2');

      const stored = await LocalStorageService.getRoutines('user-1');
      expect(stored.find((r) => r.id === 'routine-1')?.exercises).toHaveLength(1);
    });
  });

  describe('[Cyclomatic Coverage] WorkoutContext CRUD & Session Minimization', () => {
    const setSupabaseMock = (configured: boolean, client: unknown) => {
      mockSupabaseState.configured = configured;
      mockSupabaseState.client = client;
    };

    const createSupabaseMock = (selectResult?: { data: unknown; error: unknown; shouldThrow?: boolean }) => {
      const eqSelect = jest.fn(async () => {
        if (selectResult?.shouldThrow) {
          throw new Error('Network failure');
        }
        return selectResult ?? { data: sampleRoutines, error: null };
      });
      const select = jest.fn(() => ({ eq: eqSelect }));
      const insert = jest.fn(async () => ({ data: null, error: null }));
      const eqUpdate = jest.fn(async () => ({ data: null, error: null }));
      const update = jest.fn(() => ({ eq: eqUpdate }));
      const eqDelete = jest.fn(async () => ({ data: null, error: null }));
      const del = jest.fn(() => ({ eq: eqDelete }));

      const routinesTable = {
        select,
        insert,
        update,
        delete: del,
      };
      const sessionsEqUpdate = jest.fn(async (_col: string, _val: unknown) => ({ data: null, error: null }));
      const sessionsTable = {
        insert: jest.fn(async (_payload: unknown) => ({ data: null, error: null })),
        update: jest.fn((_payload: unknown) => ({ eq: sessionsEqUpdate })),
      };
      const workoutLogsTable = {
        insert: jest.fn(async (_payload: unknown) => ({ data: null, error: null })),
      };

      const channelObj: { on: jest.Mock; subscribe: jest.Mock } = {
        on: jest.fn().mockReturnThis(),
        subscribe: jest.fn(),
      };
      channelObj.subscribe.mockImplementation(() => channelObj);

      const client = {
        from: jest.fn((table: string) => {
          if (table === 'routines') return routinesTable;
          if (table === 'workout_logs') return workoutLogsTable;
          return sessionsTable;
        }),
        channel: jest.fn(() => channelObj),
        removeChannel: jest.fn(),
      };

      return {
        client,
        routinesTable,
        sessionsTable,
        sessionsEqUpdate,
        workoutLogsTable,
        eqSelect,
        eqUpdate,
        eqDelete,
      };
    };

    afterEach(() => {
      setSupabaseMock(false, null);
      (useAuth as jest.Mock).mockReturnValue(stableAuthValue);
      jest.restoreAllMocks();
    });

    describe('session minimization & activeProfile guards', () => {
      it('clears the active workout when switching to another profile', async () => {
        await LocalStorageService.saveRoutines(sampleRoutines);
        const { result, rerender } = renderHook(() => useWorkout(), { wrapper });

        await waitFor(() => {
          expect(result.current.routines).toHaveLength(2);
        });

        await act(async () => {
          await result.current.startWorkout(sampleRoutines[0]);
        });

        expect(result.current.activeSession?.user_id).toBe('user-1');

        (useAuth as jest.Mock).mockReturnValue({
          ...stableAuthValue,
          activeProfile: {
            ...stableAuthValue.activeProfile,
            id: 'user-2',
            name: 'Outro Bro',
          },
        });

        rerender();

        await waitFor(() => {
          expect(result.current.activeSession).toBeNull();
        });

        expect(result.current.currentSetLogs).toEqual([]);
        expect(result.current.isSessionMinimized).toBe(false);
      });

      it('keeps isSessionMinimized false when minimizeWorkout is called with null activeSession and when resumeWorkout is called while not minimized', async () => {
        await LocalStorageService.saveRoutines(sampleRoutines);
        const { result } = renderHook(() => useWorkout(), { wrapper });

        await waitFor(() => {
          expect(result.current.routines).toHaveLength(2);
        });

        expect(result.current.activeSession).toBeNull();
        expect(result.current.isSessionMinimized).toBe(false);

        act(() => {
          result.current.minimizeWorkout();
        });
        expect(result.current.isSessionMinimized).toBe(false);

        act(() => {
          result.current.resumeWorkout();
        });
        expect(result.current.isSessionMinimized).toBe(false);
      });

      it('transitions isSessionMinimized to true on minimizeWorkout when activeSession is active', async () => {
        await LocalStorageService.saveRoutines(sampleRoutines);
        const { result } = renderHook(() => useWorkout(), { wrapper });

        await waitFor(() => {
          expect(result.current.routines).toHaveLength(2);
        });

        await act(async () => {
          await result.current.startWorkout(sampleRoutines[0]);
        });
        expect(result.current.activeSession).not.toBeNull();

        act(() => {
          result.current.minimizeWorkout();
        });
        expect(result.current.isSessionMinimized).toBe(true);
      });

      it('clears routines and skips startWorkout when activeProfile is null', async () => {
        (useAuth as jest.Mock).mockReturnValue({
          ...stableAuthValue,
          activeProfile: null,
        });
        const getRoutinesSpy = jest.spyOn(LocalStorageService, 'getRoutines');

        const { result } = renderHook(() => useWorkout(), { wrapper });

        expect(result.current.routines).toEqual([]);
        expect(getRoutinesSpy).not.toHaveBeenCalled();

        await act(async () => {
          await result.current.startWorkout(sampleRoutines[0]);
        });
        expect(result.current.activeSession).toBeNull();
      });
    });

    describe('non-existent routineId & exerciseId guard branches', () => {
      it('no-ops updateRoutine, addExerciseToRoutine, updateExerciseInRoutine, and removeExerciseFromRoutine when routineId does not exist', async () => {
        await LocalStorageService.saveRoutines(sampleRoutines);
        const updateSpy = jest.spyOn(LocalStorageService, 'updateRoutine');
        const { result } = renderHook(() => useWorkout(), { wrapper });

        await waitFor(() => {
          expect(result.current.routines).toHaveLength(2);
        });

        await act(async () => {
          await result.current.updateRoutine('missing-routine', {
            title: 'Ignored',
            target_muscle: 'Ignored',
          });
          await result.current.addExerciseToRoutine('missing-routine', 'Agachamento', 4, 10, 'Pernas');
          await result.current.updateExerciseInRoutine('missing-routine', 'ex-1', { name: 'Ignored' });
          await result.current.removeExerciseFromRoutine('missing-routine', 'ex-1');
        });

        expect(updateSpy).not.toHaveBeenCalled();
        expect(result.current.routines).toEqual(sampleRoutines);
      });

      it('leaves existing routines and exercises intact when deleteRoutine, updateExerciseInRoutine, or removeExerciseFromRoutine target missing IDs', async () => {
        await LocalStorageService.saveRoutines(sampleRoutines);
        const { result } = renderHook(() => useWorkout(), { wrapper });

        await waitFor(() => {
          expect(result.current.routines).toHaveLength(2);
        });

        await act(async () => {
          await result.current.deleteRoutine('missing-routine');
        });
        expect(result.current.routines).toHaveLength(2);

        await act(async () => {
          await result.current.updateExerciseInRoutine('routine-1', 'missing-ex', {
            name: 'Should Not Apply',
          });
        });
        expect(result.current.routines.find((r) => r.id === 'routine-1')?.exercises).toEqual(
          sampleRoutines[0].exercises
        );

        await act(async () => {
          await result.current.removeExerciseFromRoutine('routine-1', 'missing-ex');
        });
        expect(result.current.routines.find((r) => r.id === 'routine-1')?.exercises).toEqual(
          sampleRoutines[0].exercises
        );
      });
    });

    describe('addRoutine & addExerciseToRoutine muscle fallback vs explicit', () => {
      it('adds a routine with empty exercises and uses targetRoutine.target_muscle when muscle is empty vs explicit muscle when provided', async () => {
        await LocalStorageService.saveRoutines(sampleRoutines);
        let nowTick = 1_700_000_000_000;
        jest.spyOn(Date, 'now').mockImplementation(() => {
          nowTick += 1;
          return nowTick;
        });

        const { result } = renderHook(() => useWorkout(), { wrapper });

        await waitFor(() => {
          expect(result.current.routines).toHaveLength(2);
        });

        let createdRoutine: WorkoutRoutine | undefined;
        await act(async () => {
          createdRoutine = await result.current.addRoutine('Leg Day', 'Pernas');
        });

        const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
        expect(createdRoutine).toEqual({
          id: expect.stringMatching(UUID_V4_REGEX),
          title: 'Leg Day',
          target_muscle: 'Pernas',
          created_by: 'user-1',
          exercises: [],
        });

        const legDayId = createdRoutine!.id;

        // Empty muscle falls back to targetRoutine.target_muscle ('Pernas')
        await act(async () => {
          await result.current.addExerciseToRoutine(legDayId, 'Agachamento Livre', 4, 8, '');
        });

        // Explicit muscle overrides targetRoutine.target_muscle
        await act(async () => {
          await result.current.addExerciseToRoutine(
            legDayId,
            'Panturrilha Sentado',
            3,
            15,
            'Panturrilha'
          );
        });

        const updatedLegDay = result.current.routines.find((r) => r.id === legDayId);
        expect(updatedLegDay?.exercises).toEqual([
          {
            id: 'ex_1700000000001',
            name: 'Agachamento Livre',
            defaultSets: 4,
            defaultReps: 8,
            targetMuscle: 'Pernas',
          },
          {
            id: 'ex_1700000000002',
            name: 'Panturrilha Sentado',
            defaultSets: 3,
            defaultReps: 15,
            targetMuscle: 'Panturrilha',
          },
        ]);
      });
    });

    describe('Supabase configured vs unconfigured branches', () => {
      it('does not invoke Supabase when unconfigured during load and CRUD operations', async () => {
        await LocalStorageService.saveRoutines(sampleRoutines);
        const { client } = createSupabaseMock();
        setSupabaseMock(false, client);

        const { result } = renderHook(() => useWorkout(), { wrapper });

        await waitFor(() => {
          expect(result.current.routines).toHaveLength(2);
        });

        await act(async () => {
          await result.current.addRoutine('Ombros', 'Ombros');
        });
        await act(async () => {
          await result.current.updateRoutine('routine-1', { title: 'Peito Plus', target_muscle: 'Peito' });
        });
        await act(async () => {
          await result.current.addExerciseToRoutine('routine-1', 'Crucifixo', 3, 12, '');
        });
        await act(async () => {
          await result.current.updateExerciseInRoutine('routine-1', 'ex-1', { defaultSets: 5 });
        });
        await act(async () => {
          await result.current.removeExerciseFromRoutine('routine-1', 'ex-2');
        });
        await act(async () => {
          await result.current.deleteRoutine('routine-2');
        });

        expect(client.from).not.toHaveBeenCalled();
        expect(client.channel).not.toHaveBeenCalled();
        expect(result.current.routines.some((r) => r.title === 'Ombros')).toBe(true);
        expect(result.current.routines.some((r) => r.id === 'routine-2')).toBe(false);
      });

      it('loads routines from Supabase and syncs CRUD operations when Supabase is configured', async () => {
        const { client, routinesTable, eqSelect, eqUpdate, eqDelete } = createSupabaseMock({
          data: sampleRoutines,
          error: null,
        });
        setSupabaseMock(true, client);
        const getLocalSpy = jest.spyOn(LocalStorageService, 'getRoutines');

        const { result, unmount } = renderHook(() => useWorkout(), { wrapper });

        await waitFor(() => {
          expect(result.current.routines).toHaveLength(2);
        });

        expect(client.from).toHaveBeenCalledWith('routines');
        expect(routinesTable.select).toHaveBeenCalledWith('*');
        expect(eqSelect).toHaveBeenCalledWith('created_by', 'user-1');
        expect(getLocalSpy).not.toHaveBeenCalled();

        await act(async () => {
          await result.current.addRoutine('Braços', 'Bíceps');
        });
        expect(routinesTable.insert).toHaveBeenCalledWith(
          expect.objectContaining({
            title: 'Braços',
            target_muscle: 'Bíceps',
            created_by: 'user-1',
            exercises: [],
          })
        );

        await act(async () => {
          await result.current.updateRoutine('routine-1', {
            title: 'Peito Avançado',
            target_muscle: 'Peito Superior',
          });
        });
        expect(routinesTable.update).toHaveBeenCalledWith({
          title: 'Peito Avançado',
          target_muscle: 'Peito Superior',
        });
        expect(eqUpdate).toHaveBeenCalledWith('id', 'routine-1');

        await act(async () => {
          await result.current.addExerciseToRoutine('routine-1', 'Crucifixo', 3, 12, '');
        });
        expect(routinesTable.update).toHaveBeenCalledWith({
          exercises: expect.arrayContaining([
            expect.objectContaining({ name: 'Crucifixo', targetMuscle: 'Peito Superior' }),
          ]),
        });

        await act(async () => {
          await result.current.updateExerciseInRoutine('routine-1', 'ex-1', { defaultSets: 6 });
        });
        expect(routinesTable.update).toHaveBeenCalledWith({
          exercises: expect.arrayContaining([
            expect.objectContaining({ id: 'ex-1', defaultSets: 6 }),
          ]),
        });

        await act(async () => {
          await result.current.removeExerciseFromRoutine('routine-1', 'ex-2');
        });
        expect(eqUpdate).toHaveBeenCalledWith('id', 'routine-1');

        await act(async () => {
          await result.current.deleteRoutine('routine-2');
        });
        expect(routinesTable.delete).toHaveBeenCalled();
        expect(eqDelete).toHaveBeenCalledWith('id', 'routine-2');

        // Non-existent routineId skips Supabase update
        const updateCallsBeforeMissing = routinesTable.update.mock.calls.length;
        await act(async () => {
          await result.current.updateRoutine('missing-id', { title: 'X', target_muscle: 'Y' });
          await result.current.addExerciseToRoutine('missing-id', 'Ex', 3, 10, 'Geral');
        });
        expect(routinesTable.update.mock.calls.length).toBe(updateCallsBeforeMissing);

        unmount();
        expect(client.removeChannel).toHaveBeenCalled();
      });

      it('falls back to LocalStorageService when Supabase query returns an error or throws', async () => {
        await LocalStorageService.saveRoutines(sampleRoutines);

        // Case 1: Supabase returns error object
        const errorMock = createSupabaseMock({ data: null, error: { message: 'RLS error' } });
        setSupabaseMock(true, errorMock.client);

        const firstRender = renderHook(() => useWorkout(), { wrapper });
        await waitFor(() => {
          expect(firstRender.result.current.routines).toHaveLength(2);
        });
        firstRender.unmount();

        // Case 2: Supabase throws exception
        const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
        const throwMock = createSupabaseMock({ data: null, error: null, shouldThrow: true });
        setSupabaseMock(true, throwMock.client);

        const secondRender = renderHook(() => useWorkout(), { wrapper });
        await waitFor(() => {
          expect(secondRender.result.current.routines).toHaveLength(2);
        });
        expect(warnSpy).toHaveBeenCalledWith('Erro ao carregar fichas do Supabase:', expect.any(Error));
        secondRender.unmount();
      });

      it('generates UUIDs and omits routine_id from Supabase workout_sessions payloads across routine, session, logSet, finishWorkout, and cancelWorkout', async () => {
        const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
        const { client, routinesTable, sessionsTable, sessionsEqUpdate, workoutLogsTable } =
          createSupabaseMock({
            data: sampleRoutines,
            error: null,
          });
        setSupabaseMock(true, client);

        const { result, unmount } = renderHook(() => useWorkout(), { wrapper });

        await waitFor(() => {
          expect(result.current.routines).toHaveLength(2);
        });

        // 1. addRoutine inserts a valid UUID id into routines
        let createdRoutine: WorkoutRoutine | undefined;
        await act(async () => {
          createdRoutine = await result.current.addRoutine('Push UUID', 'Peito');
        });
        expect(createdRoutine?.id).toMatch(UUID_V4_REGEX);
        expect(routinesTable.insert).toHaveBeenCalledWith(
          expect.objectContaining({
            id: expect.stringMatching(UUID_V4_REGEX),
            title: 'Push UUID',
          })
        );

        // 2. startWorkout creates activeSession.id as UUID, keeps routine_id locally, and omits routine_id from Supabase insert
        await act(async () => {
          await result.current.startWorkout(sampleRoutines[0]);
        });
        const firstSessionId = result.current.activeSession?.id;
        expect(firstSessionId).toMatch(UUID_V4_REGEX);
        expect(result.current.activeSession?.routine_id).toBe('routine-1');
        expect(sessionsTable.insert).toHaveBeenCalledTimes(1);
        const insertSessionPayload = sessionsTable.insert.mock.calls[0][0] as Record<string, unknown>;
        expect(insertSessionPayload.id).toBe(firstSessionId);
        expect(insertSessionPayload).not.toHaveProperty('routine_id');

        // 3. logSet updates workout_sessions without routine_id and inserts workout_logs with UUID id & matching session_id
        await act(async () => {
          await result.current.logSet('Supino Reto', 80, 10);
        });
        expect(sessionsTable.update).toHaveBeenCalledTimes(1);
        const logSetSessionPayload = sessionsTable.update.mock.calls[0][0] as Record<string, unknown>;
        expect(logSetSessionPayload).not.toHaveProperty('routine_id');
        expect(sessionsEqUpdate).toHaveBeenCalledWith('id', firstSessionId);

        expect(workoutLogsTable.insert).toHaveBeenCalledTimes(1);
        const insertedLogPayload = workoutLogsTable.insert.mock.calls[0][0] as Record<string, unknown>;
        expect(insertedLogPayload.id).toMatch(UUID_V4_REGEX);
        expect(insertedLogPayload.session_id).toBe(firstSessionId);

        // 4. finishWorkout updates workout_sessions with valid UUID .eq('id', ...) and without routine_id
        await act(async () => {
          await result.current.finishWorkout();
        });
        expect(sessionsTable.update).toHaveBeenCalledTimes(2);
        const finishPayload = sessionsTable.update.mock.calls[1][0] as Record<string, unknown>;
        expect(finishPayload.status).toBe('completed');
        expect(finishPayload).not.toHaveProperty('routine_id');
        expect(sessionsEqUpdate).toHaveBeenLastCalledWith('id', firstSessionId);

        // 5. cancelWorkout updates workout_sessions with valid UUID .eq('id', ...) and without routine_id
        await act(async () => {
          await result.current.startWorkout(sampleRoutines[1]);
        });
        const secondSessionId = result.current.activeSession?.id;
        expect(secondSessionId).toMatch(UUID_V4_REGEX);

        await act(async () => {
          await result.current.cancelWorkout();
        });
        expect(sessionsTable.update).toHaveBeenCalledTimes(3);
        const cancelPayload = sessionsTable.update.mock.calls[2][0] as Record<string, unknown>;
        expect(cancelPayload).toEqual(
          expect.objectContaining({
            status: 'cancelled',
            ended_at: expect.any(String),
          })
        );
        expect(cancelPayload).not.toHaveProperty('routine_id');
        expect(sessionsEqUpdate).toHaveBeenLastCalledWith('id', secondSessionId);

        unmount();
      });

      it('does not write workout sessions or logs to Supabase when isSupabaseConfigured is false across startWorkout, logSet, finishWorkout, and cancelWorkout', async () => {
        await LocalStorageService.saveRoutines(sampleRoutines);
        const { client, sessionsTable, workoutLogsTable } = createSupabaseMock();
        setSupabaseMock(false, client);

        const { result } = renderHook(() => useWorkout(), { wrapper });

        await waitFor(() => {
          expect(result.current.routines).toHaveLength(2);
        });

        const emptyExerciseRoutine: WorkoutRoutine = {
          id: 'routine-empty-ex',
          title: 'Treino Sem Exercício',
          target_muscle: 'Geral',
          created_by: 'user-1',
          exercises: [],
        };

        await act(async () => {
          await result.current.startWorkout(emptyExerciseRoutine);
        });
        expect(result.current.activeSession?.current_exercise).toBe('Exercício Inicial');
        expect(result.current.activeSession?.routine_id).toBe('routine-empty-ex');

        await act(async () => {
          await result.current.logSet('Supino Reto', 60, 10);
        });
        expect(result.current.currentSetLogs).toHaveLength(1);

        let finishResult: { broPointsEarned: number } | undefined;
        await act(async () => {
          finishResult = await result.current.finishWorkout();
        });
        expect(finishResult).toEqual(expect.objectContaining({ broPointsEarned: 185, achievementPoints: expect.any(Number) })); // 50 start + 35 PR set + 100 finish
        expect(result.current.activeSession).toBeNull();

        await act(async () => {
          await result.current.startWorkout(sampleRoutines[0]);
        });
        expect(result.current.activeSession?.current_exercise).toBe('Supino Reto');

        await act(async () => {
          await result.current.cancelWorkout();
        });
        expect(result.current.activeSession).toBeNull();
        expect(result.current.currentSetLogs).toEqual([]);
        expect(result.current.isSessionMinimized).toBe(false);

        expect(client.from).not.toHaveBeenCalled();
        expect(sessionsTable.insert).not.toHaveBeenCalled();
        expect(sessionsTable.update).not.toHaveBeenCalled();
        expect(workoutLogsTable.insert).not.toHaveBeenCalled();
      });

      it('no-ops logSet, finishWorkout, and cancelWorkout Supabase writes when activeSession is null', async () => {
        const { client, sessionsTable, workoutLogsTable } = createSupabaseMock({
          data: sampleRoutines,
          error: null,
        });
        setSupabaseMock(true, client);

        const saveSessionSpy = jest.spyOn(LocalStorageService, 'saveSession');
        const saveSetLogSpy = jest.spyOn(LocalStorageService, 'saveSetLog');

        const { result, unmount } = renderHook(() => useWorkout(), { wrapper });

        await waitFor(() => {
          expect(result.current.routines).toHaveLength(2);
        });

        expect(result.current.activeSession).toBeNull();

        await act(async () => {
          await result.current.logSet('Supino Reto', 100, 8);
        });
        expect(result.current.currentSetLogs).toEqual([]);
        expect(saveSessionSpy).not.toHaveBeenCalled();
        expect(saveSetLogSpy).not.toHaveBeenCalled();

        let finishResult: { broPointsEarned: number } | undefined;
        await act(async () => {
          finishResult = await result.current.finishWorkout();
        });
        expect(finishResult).toEqual({ broPointsEarned: 0, newAchievements: [], achievementPoints: 0 });
        expect(stableAuthValue.addBroPoints).not.toHaveBeenCalled();
        expect(stableAuthValue.incrementStreak).not.toHaveBeenCalled();

        await act(async () => {
          await result.current.cancelWorkout();
        });
        expect(result.current.activeSession).toBeNull();
        expect(result.current.currentSetLogs).toEqual([]);
        expect(result.current.isSessionMinimized).toBe(false);
        expect(stableAuthValue.trackPresenceStatus).toHaveBeenCalledWith('ONLINE');

        expect(sessionsTable.insert).not.toHaveBeenCalled();
        expect(sessionsTable.update).not.toHaveBeenCalled();
        expect(workoutLogsTable.insert).not.toHaveBeenCalled();

        unmount();
      });

      it('evaluates logSet PR boundaries (weight 50 vs 51 on set 1, 99 vs 100 on later sets) and skips startWorkout Supabase insert when activeProfile is null', async () => {
        const { client, sessionsTable } = createSupabaseMock({
          data: sampleRoutines,
          error: null,
        });
        setSupabaseMock(true, client);

        const { result, unmount } = renderHook(() => useWorkout(), { wrapper });

        await waitFor(() => {
          expect(result.current.routines).toHaveLength(2);
        });

        await act(async () => {
          await result.current.startWorkout(sampleRoutines[0]);
        });

        // Set 1 with weight 50 -> NOT PR (50 > 50 is false) -> +10 pts (50 -> 60)
        await act(async () => {
          await result.current.logSet('Supino Reto', 50, 10);
        });
        expect(result.current.currentSetLogs[0].is_pr).toBe(false);
        expect(result.current.activeSession?.bro_points_earned).toBe(60);

        // Set 2 with weight 99 -> NOT PR (99 >= 100 is false, setNumber !== 1) -> +10 pts (60 -> 70)
        await act(async () => {
          await result.current.logSet('Supino Reto', 99, 8);
        });
        expect(result.current.currentSetLogs[1].is_pr).toBe(false);
        expect(result.current.activeSession?.bro_points_earned).toBe(70);

        // Set 3 with weight 100 -> PR (100 >= 100 is true) -> +35 pts (70 -> 105)
        await act(async () => {
          await result.current.logSet('Supino Reto', 100, 6);
        });
        expect(result.current.currentSetLogs[2].is_pr).toBe(true);
        expect(result.current.activeSession?.bro_points_earned).toBe(105);

        unmount();

        // Null activeProfile skips startWorkout even when Supabase is configured
        (useAuth as jest.Mock).mockReturnValue({
          ...stableAuthValue,
          activeProfile: null,
        });
        const insertCallsBeforeNullProfile = sessionsTable.insert.mock.calls.length;
        const nullProfileHook = renderHook(() => useWorkout(), { wrapper });

        await act(async () => {
          await nullProfileHook.result.current.startWorkout(sampleRoutines[0]);
        });
        expect(nullProfileHook.result.current.activeSession).toBeNull();
        expect(sessionsTable.insert.mock.calls.length).toBe(insertCallsBeforeNullProfile);

        nullProfileHook.unmount();
      });
    });

    describe('LocalStorageService.getRoutines & mutation edge branches', () => {
      it('initializes empty storage to DEFAULT_ROUTINES and parses valid routines with or without profileId filter', async () => {
        const initial = await LocalStorageService.getRoutines();
        expect(initial).toEqual([]);

        const multiProfileRoutines: WorkoutRoutine[] = [
          ...sampleRoutines,
          {
            id: 'routine-other',
            title: 'Outro Bro',
            target_muscle: 'Pernas',
            created_by: 'user-2',
            exercises: [],
          },
          {
            id: 'routine-legacy',
            title: 'Legado',
            target_muscle: 'Geral',
            exercises: [],
          },
        ];
        await AsyncStorage.setItem('@mybroth_routines', JSON.stringify(multiProfileRoutines));

        // Without profileId: filters out legacy without created_by, persists cleaned list, returns both user-1 and user-2
        const allValid = await LocalStorageService.getRoutines();
        expect(allValid.map((r) => r.id)).toEqual(['routine-1', 'routine-2', 'routine-other']);
        const persistedRaw = await AsyncStorage.getItem('@mybroth_routines');
        expect(JSON.parse(persistedRaw as string).map((r: WorkoutRoutine) => r.id)).toEqual([
          'routine-1',
          'routine-2',
          'routine-other',
        ]);

        // With profileId: returns only user-2
        const user2Only = await LocalStorageService.getRoutines('user-2');
        expect(user2Only.map((r) => r.id)).toEqual(['routine-other']);
      });

      it('returns empty array when stored routines JSON is corrupted and no-ops update/delete on missing IDs', async () => {
        await AsyncStorage.setItem('@mybroth_routines', '{invalid-json');
        expect(await LocalStorageService.getRoutines('user-1')).toEqual([]);

        await LocalStorageService.saveRoutines(sampleRoutines);
        await LocalStorageService.updateRoutine({
          id: 'does-not-exist',
          title: 'Ghost',
          target_muscle: 'Geral',
          created_by: 'user-1',
          exercises: [],
        });
        await LocalStorageService.deleteRoutine('does-not-exist');

        const remaining = await LocalStorageService.getRoutines('user-1');
        expect(remaining).toEqual(sampleRoutines);
      });
    });
  });
});
