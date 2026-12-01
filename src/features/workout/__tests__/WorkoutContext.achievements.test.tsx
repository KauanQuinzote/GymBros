/**
 * @jest-environment jsdom
 */
import React from 'react';
import { act, renderHook } from '@testing-library/react';
import { WorkoutProvider, useWorkout } from '../context/WorkoutContext';
import { useAuth } from '../../auth/context/AuthContext';
import { AchievementService, ACHIEVEMENTS } from '../../gamification';
import { WorkoutRoutine } from '../../../shared/types';

jest.mock('../../auth/context/AuthContext', () => ({ useAuth: jest.fn() }));
jest.mock('../../../shared/services/supabaseClient', () => ({ isSupabaseConfigured: false, supabase: null }));
jest.mock('../../../shared/services/notifications', () => ({ NotificationService: { init: jest.fn() } }));
jest.mock('../services/restTimerFeedback', () => ({
  RestTimerFeedbackService: { playCompletionFeedback: jest.fn().mockResolvedValue(undefined) },
}));
jest.mock('../../../shared/services/storage', () => ({
  DEFAULT_REST_TIMER_SETTINGS: { soundEnabled: true, hapticsEnabled: true, defaultRestDuration: 60 },
  LocalStorageService: {
    getRoutines: jest.fn().mockResolvedValue([]),
    getRestTimerSettings: jest.fn().mockResolvedValue({ soundEnabled: true, hapticsEnabled: true, defaultRestDuration: 60 }),
    saveRestTimerSettings: jest.fn().mockResolvedValue(undefined),
    saveSession: jest.fn().mockResolvedValue(undefined),
    saveSetLog: jest.fn().mockResolvedValue(undefined),
    getLastExerciseLog: jest.fn().mockResolvedValue(null),
  },
}));

const profile = { id: 'profile-1', name: 'Kauan', initials: 'K', avatar_color: '#0A84FF', bro_points: 100, streak: 1 };
const routine: WorkoutRoutine = {
  id: 'routine-1', title: 'Peito', target_muscle: 'Peito',
  exercises: [{ id: 'e1', name: 'Supino reto', defaultSets: 4, defaultReps: 10, targetMuscle: 'Peito' }],
};
const firstWorkout = ACHIEVEMENTS.find((a) => a.id === 'consistency-workouts-1')!;

describe('WorkoutContext - conquistas ao concluir o treino', () => {
  const addBroPoints = jest.fn().mockResolvedValue(undefined);
  const wrapper = ({ children }: { children: React.ReactNode }) => <WorkoutProvider>{children}</WorkoutProvider>;

  beforeEach(() => {
    jest.restoreAllMocks();
    addBroPoints.mockClear();
    (useAuth as jest.Mock).mockReturnValue({
      activeProfile: profile, partnerProfile: null, profiles: [profile],
      addBroPoints, incrementStreak: jest.fn().mockResolvedValue(undefined),
      trackPresenceStatus: jest.fn().mockResolvedValue(undefined),
    });
  });

  const finish = async () => {
    const { result } = renderHook(() => useWorkout(), { wrapper });
    await act(async () => { await result.current.startWorkout(routine); });
    await act(async () => { await result.current.logSet('Supino reto', 60, 10); });
    let finished: Awaited<ReturnType<typeof result.current.finishWorkout>> | undefined;
    await act(async () => { finished = await result.current.finishWorkout(); });
    return finished!;
  };

  it('avalia as conquistas depois de salvar o treino e devolve as novas', async () => {
    const sync = jest.spyOn(AchievementService, 'syncProfile').mockImplementation(async (_id, grant) => {
      await grant?.(10);
      return { newlyUnlocked: [firstWorkout], pointsGranted: 10, baseline: false, baselineCount: 0, nextGoal: null };
    });

    const finished = await finish();

    expect(sync).toHaveBeenCalledWith('profile-1', expect.any(Function), { excludeSessionId: expect.any(String) });
    expect(finished.newAchievements).toEqual([firstWorkout]);
    expect(finished.achievementPoints).toBe(10);
    expect(addBroPoints).toHaveBeenLastCalledWith(10);
  });

  it('conclui o treino mesmo se a avaliação de conquistas falhar', async () => {
    jest.spyOn(AchievementService, 'syncProfile').mockRejectedValue(new Error('storage'));
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);

    const finished = await finish();

    expect(finished.broPointsEarned).toBeGreaterThan(0);
    expect(finished.newAchievements).toEqual([]);
    expect(finished.achievementPoints).toBe(0);
  });
});
