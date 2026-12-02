/**
 * @jest-environment jsdom
 */
import React from 'react';
import { act, renderHook } from '@testing-library/react';
import { WorkoutProvider, useWorkout } from '../context/WorkoutContext';
import { useAuth } from '../../auth/context/AuthContext';
import { LocalStorageService } from '../../../shared/services/storage';
import { RestTimerFeedbackService } from '../services/restTimerFeedback';

jest.mock('../../auth/context/AuthContext', () => ({
  useAuth: jest.fn(),
}));

jest.mock('../../../shared/services/supabaseClient', () => ({
  isSupabaseConfigured: false,
  supabase: null,
}));

jest.mock('../../../shared/services/notifications', () => ({
  NotificationService: { init: jest.fn() },
}));

jest.mock('../../../shared/services/storage', () => ({
  DEFAULT_REST_TIMER_SETTINGS: {
    soundEnabled: true,
    hapticsEnabled: true,
    defaultRestDuration: 60,
  },
  LocalStorageService: {
    getRestTimerSettings: jest.fn(),
    saveRestTimerSettings: jest.fn(),
    saveSession: jest.fn().mockResolvedValue(undefined),
    saveSetLog: jest.fn().mockResolvedValue(undefined),
    getRoutines: jest.fn().mockResolvedValue([]),
    getLastExerciseLog: jest.fn().mockResolvedValue(null),
  },
}));

jest.mock('../services/restTimerFeedback', () => ({
  RestTimerFeedbackService: {
    playCompletionFeedback: jest.fn().mockResolvedValue(undefined),
  },
}));

const mockedUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;

describe('WorkoutContext - rest timer feedback', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    jest.mocked(LocalStorageService.getRestTimerSettings).mockResolvedValue({
      soundEnabled: true,
      hapticsEnabled: true,
      defaultRestDuration: 2,
    });
    mockedUseAuth.mockReturnValue({
      authUserId: null,
      signInWithEmail: jest.fn().mockResolvedValue(undefined),
      signUpWithEmail: jest.fn().mockResolvedValue(undefined),
      signOutAccount: jest.fn().mockResolvedValue(undefined),
      activeProfile: null,
      partnerProfile: null,
      profiles: [],
      isPartnerOnline: false,
      partnerStatus: 'OFFLINE',
      onlineBros: [],
      logout: jest.fn(),
      addBroPoints: jest.fn(),
      incrementStreak: jest.fn(),
      loadProfiles: jest.fn(),
      refreshProfiles: jest.fn().mockResolvedValue(undefined),
      trackPresenceStatus: jest.fn(),
      setPresenceScopes: jest.fn(),
      isLoading: false,
    });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('triggers completion feedback once and allows a new timer cycle', async () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <WorkoutProvider>{children}</WorkoutProvider>
    );
    const { result } = renderHook(() => useWorkout(), { wrapper });

    await act(async () => {});

    act(() => {
      result.current.startRestTimer();
    });

    await act(async () => {
      jest.advanceTimersByTime(2000);
    });

    expect(RestTimerFeedbackService.playCompletionFeedback).toHaveBeenCalledTimes(1);

    act(() => {
      result.current.startRestTimer();
    });

    await act(async () => {
      jest.advanceTimersByTime(2000);
    });

    expect(RestTimerFeedbackService.playCompletionFeedback).toHaveBeenCalledTimes(2);
  });

  it('stops the rest timer immediately when the workout is finished', async () => {
    let finishSavingSession!: () => void;
    mockedUseAuth.mockReturnValue({
      authUserId: null,
      signInWithEmail: jest.fn().mockResolvedValue(undefined),
      signUpWithEmail: jest.fn().mockResolvedValue(undefined),
      signOutAccount: jest.fn().mockResolvedValue(undefined),
      activeProfile: {
        id: 'profile-1',
        name: 'Kauan',
        initials: 'K',
        avatar_color: '#0A84FF',
        bro_points: 100,
        streak: 1,
      },
      partnerProfile: null,
      profiles: [],
      isPartnerOnline: false,
      partnerStatus: 'OFFLINE',
      onlineBros: [],
      logout: jest.fn(),
      addBroPoints: jest.fn().mockResolvedValue(undefined),
      incrementStreak: jest.fn().mockResolvedValue(undefined),
      loadProfiles: jest.fn(),
      refreshProfiles: jest.fn().mockResolvedValue(undefined),
      trackPresenceStatus: jest.fn().mockResolvedValue(undefined),
      setPresenceScopes: jest.fn(),
      isLoading: false,
    });

    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <WorkoutProvider>{children}</WorkoutProvider>
    );
    const { result } = renderHook(() => useWorkout(), { wrapper });
    await act(async () => {});

    await act(async () => {
      await result.current.startWorkout({
        id: 'routine-1',
        title: 'Treino de peito',
        target_muscle: 'Peito',
        exercises: [],
      });
    });
    await act(async () => { await result.current.logSet('Supino', 60, 10); });
    act(() => result.current.startRestTimer(1));
    jest.mocked(LocalStorageService.saveSession).mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          finishSavingSession = resolve;
        }),
    );

    let finishWorkout!: Promise<{ broPointsEarned: number }>;
    act(() => {
      finishWorkout = result.current.finishWorkout();
    });

    expect(result.current.isTimerRunning).toBe(false);
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
    expect(RestTimerFeedbackService.playCompletionFeedback).not.toHaveBeenCalled();

    await act(async () => {
      finishSavingSession();
      await finishWorkout;
    });
  });
});
