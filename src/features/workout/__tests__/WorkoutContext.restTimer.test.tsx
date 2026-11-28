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
      activeProfile: null,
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
});
