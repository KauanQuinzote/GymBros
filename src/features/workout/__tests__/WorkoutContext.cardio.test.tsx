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
    saveCardioLog: jest.fn().mockResolvedValue(undefined),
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
  ],
};

describe('WorkoutContext - cardio (issue #10)', () => {
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <WorkoutProvider>{children}</WorkoutProvider>
  );
  const addBroPoints = jest.fn().mockResolvedValue(undefined);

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
      addBroPoints,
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

  it('registra o cardio vinculado à sessão ativa, com +10 pts e persistência local', async () => {
    const { result } = await startSession();
    const sessionId = result.current.activeSession!.id;

    let ok = false;
    await act(async () => {
      ok = await result.current.logCardio('outdoor_run', { duration_minutes: '25', distance_km: '5' });
    });

    expect(ok).toBe(true);
    expect(result.current.cardioLogs).toHaveLength(1);
    expect(result.current.cardioLogs[0]).toEqual(
      expect.objectContaining({ workout_id: sessionId, modality: 'outdoor_run', pace_min_km: '5:00' })
    );
    expect(result.current.activeSession!.bro_points_earned).toBe(60);
    expect(LocalStorageService.saveCardioLog).toHaveBeenCalledWith(
      sessionId,
      expect.objectContaining({ modality: 'outdoor_run' })
    );
  });

  it('rejeita métricas inválidas para a modalidade sem registrar nada', async () => {
    const { result } = await startSession();

    let ok = true;
    await act(async () => {
      ok = await result.current.logCardio('treadmill', { duration_minutes: '30' });
    });

    expect(ok).toBe(false);
    expect(result.current.cardioLogs).toHaveLength(0);
  });

  it('inclui o resumo do cardio na sessão concluída e no retorno de finishWorkout', async () => {
    const { result } = await startSession();
    await act(async () => {
      await result.current.logCardio('treadmill', {
        duration_minutes: '20', avg_speed_kmh: '9', incline_percentage: '4', calories_burned: '180',
      });
    });

    let finish: Awaited<ReturnType<typeof result.current.finishWorkout>> = { broPointsEarned: 0 };
    await act(async () => {
      finish = await result.current.finishWorkout();
    });

    const summary = { entries: 1, total_minutes: 20, total_distance_km: 3, total_calories: 180, modalities: ['treadmill'] };
    expect(finish.cardioSummary).toEqual(summary);
    expect(finish.broPointsEarned).toBe(50 + 10 + 100);
    expect(LocalStorageService.saveSession).toHaveBeenLastCalledWith(
      expect.objectContaining({ status: 'completed', cardio_summary: summary })
    );
    expect(result.current.cardioLogs).toHaveLength(0);
  });

  it('não adiciona cardio_summary quando a sessão não teve cardio', async () => {
    const { result } = await startSession();
    let finish: Awaited<ReturnType<typeof result.current.finishWorkout>> = { broPointsEarned: 0 };
    await act(async () => {
      finish = await result.current.finishWorkout();
    });

    expect(finish.cardioSummary).toBeUndefined();
    const saved = (LocalStorageService.saveSession as jest.Mock).mock.calls.at(-1)[0];
    expect(saved).not.toHaveProperty('cardio_summary');
  });
});
