/**
 * @jest-environment jsdom
 */
import React from 'react';
import { act, renderHook } from '@testing-library/react';
import { WorkoutProvider, useWorkout } from '../context/WorkoutContext';
import { useAuth } from '../../auth/context/AuthContext';
import { LocalStorageService } from '../../../shared/services/storage';
import { WorkoutRoutine } from '../../../shared/types';

jest.mock('../../auth/context/AuthContext', () => ({
  useAuth: jest.fn(),
}));

jest.mock('../../../shared/services/supabaseClient', () => ({
  isSupabaseConfigured: false,
  supabase: null,
}));

jest.mock('../../../shared/services/notifications', () => ({
  NotificationService: {
    init: jest.fn(),
  },
}));

jest.mock('../services/restTimerFeedback', () => ({
  RestTimerFeedbackService: {
    playCompletionFeedback: jest.fn().mockResolvedValue(undefined),
  },
}));

jest.mock('../../../shared/services/storage', () => ({
  DEFAULT_REST_TIMER_SETTINGS: {
    soundEnabled: true,
    hapticsEnabled: true,
    defaultRestDuration: 60,
  },
  LocalStorageService: {
    getRoutines: jest.fn().mockResolvedValue([]),
    getRestTimerSettings: jest.fn().mockResolvedValue({
      soundEnabled: true,
      hapticsEnabled: true,
      defaultRestDuration: 60,
    }),
    saveRestTimerSettings: jest.fn().mockResolvedValue(undefined),
    saveSession: jest.fn().mockResolvedValue(undefined),
    saveSetLog: jest.fn().mockResolvedValue(undefined),
    getLastExerciseLog: jest.fn().mockResolvedValue(null),
  },
}));

const mockedUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;
const profile = {
  id: 'profile-1',
  name: 'Kauan',
  initials: 'K',
  avatar_color: '#0A84FF',
  pin_code: '1234',
  bro_points: 100,
  streak: 1,
};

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

describe('WorkoutContext - séries avançadas (issue #9)', () => {
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <WorkoutProvider>{children}</WorkoutProvider>
  );

  beforeEach(() => {
    jest.clearAllMocks();
    mockedUseAuth.mockReturnValue({
      authUserId: null,
      signInWithEmail: jest.fn(),
      signUpWithEmail: jest.fn(),
      signOutAccount: jest.fn(),
      activeProfile: profile,
      partnerProfile: null,
      profiles: [profile],
      isPartnerOnline: false,
      partnerStatus: 'OFFLINE',
      onlineBros: [],
      logout: jest.fn(),
      addBroPoints: jest.fn().mockResolvedValue(undefined),
      incrementStreak: jest.fn().mockResolvedValue(undefined),
      loadProfiles: jest.fn().mockResolvedValue(undefined),
      trackPresenceStatus: jest.fn().mockResolvedValue(undefined),
      setPresenceScope: jest.fn(),
      authUserId: null,
      signInWithEmail: jest.fn().mockResolvedValue(undefined),
      signUpWithEmail: jest.fn().mockResolvedValue(undefined),
      signOutAccount: jest.fn().mockResolvedValue(undefined),
      isLoading: false,
    });
  });

  const startSession = async () => {
    const hook = renderHook(() => useWorkout(), { wrapper });
    await act(async () => {
      await hook.result.current.startWorkout(routine);
    });
    return hook;
  };

  it('records set_type normal by default for backwards compatibility', async () => {
    const { result } = await startSession();
    await act(async () => {
      await result.current.logSet('Supino reto', 40, 10);
    });

    expect(result.current.currentSetLogs[0].set_type).toBe('normal');
  });

  it('should record dropset drops correctly in workout log', async () => {
    const { result } = await startSession();
    const drops = [
      { weight_kg: 80, reps: 6 },
      { weight_kg: 60, reps: 8 },
    ];

    await act(async () => {
      await result.current.logSet('Supino reto', 100, 8, { setType: 'dropset', dropsetSubsets: drops });
    });

    const [log] = result.current.currentSetLogs;
    expect(log).toEqual(
      expect.objectContaining({ set_type: 'dropset', weight_kg: 100, reps: 8, dropset_subsets: drops })
    );
    expect(LocalStorageService.saveSetLog).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ set_type: 'dropset', dropset_subsets: drops })
    );
  });

  it('never flags warmup sets as PR', async () => {
    const { result } = await startSession();
    await act(async () => {
      await result.current.logSet('Supino reto', 120, 5, { setType: 'warmup' });
    });

    expect(result.current.currentSetLogs[0]).toEqual(
      expect.objectContaining({ set_type: 'warmup', is_pr: false })
    );
  });

  it('stores the linked exercise of a biset and can skip the rest timer between the pair', async () => {
    const { result } = await startSession();
    await act(async () => {
      await result.current.logSet('Supino reto', 30, 12, {
        setType: 'biset',
        bisetLinkedExercise: 'Crucifixo',
        skipRestTimer: true,
      });
    });

    expect(result.current.currentSetLogs[0]).toEqual(
      expect.objectContaining({ set_type: 'biset', biset_linked_exercise: 'Crucifixo' })
    );
    expect(result.current.isTimerRunning).toBe(false);
  });

  it('ignores invalid advanced options (dropset without drops)', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const { result } = await startSession();
    await act(async () => {
      await result.current.logSet('Supino reto', 100, 8, { setType: 'dropset', dropsetSubsets: [] });
    });

    expect(result.current.currentSetLogs).toHaveLength(0);
    warn.mockRestore();
  });
});
