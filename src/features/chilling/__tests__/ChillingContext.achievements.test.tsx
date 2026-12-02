/**
 * @jest-environment jsdom
 */
import React from 'react';
import { renderHook, act, waitFor } from '@testing-library/react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ChillingProvider, useChilling } from '../context/ChillingContext';
import { useAuth } from '../../auth/context/AuthContext';
import { AchievementService } from '../../gamification';

jest.mock('../../auth/context/AuthContext');
jest.mock('../../../shared/services/supabaseClient', () => ({ isSupabaseConfigured: false, supabase: null }));

const profile = { id: 'user-sender', name: 'Kauan', initials: 'KQ', avatar_color: '#00F0FF', bro_points: 100, streak: 5 };

describe('ChillingContext - conquistas sociais', () => {
  const addBroPoints = jest.fn().mockResolvedValue(undefined);

  beforeEach(async () => {
    jest.restoreAllMocks();
    await AsyncStorage.clear();
    (useAuth as jest.Mock).mockReturnValue({
      activeProfile: profile, partnerProfile: null, profiles: [profile], addBroPoints,
    });
  });

  it('avalia as conquistas depois de salvar a provocação, creditando pelo addBroPoints', async () => {
    const sync = jest.spyOn(AchievementService, 'syncProfile').mockImplementation(async (_id, grant) => {
      const stored = JSON.parse((await AsyncStorage.getItem('@gymbros_nudges_history')) ?? '[]');
      expect(stored).toHaveLength(1);
      await grant?.(10);
      return { newlyUnlocked: [], pointsGranted: 10, baseline: false, baselineCount: 0, nextGoal: null };
    });
    const wrapper = ({ children }: { children: React.ReactNode }) => <ChillingProvider>{children}</ChillingProvider>;
    const { result } = renderHook(() => useChilling(), { wrapper });

    await act(async () => {
      await result.current.sendNudge('Bora treinar', 'brother', undefined, 'user-receiver');
    });

    await waitFor(() => expect(sync).toHaveBeenCalledWith('user-sender', expect.any(Function)));
    expect(addBroPoints).toHaveBeenCalledWith(10);
  });

  it('envia a provocação mesmo se a avaliação de conquistas falhar', async () => {
    jest.spyOn(AchievementService, 'syncProfile').mockRejectedValue(new Error('storage'));
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const wrapper = ({ children }: { children: React.ReactNode }) => <ChillingProvider>{children}</ChillingProvider>;
    const { result } = renderHook(() => useChilling(), { wrapper });

    await act(async () => {
      await result.current.sendNudge('Bora treinar', 'brother', undefined, 'user-receiver');
    });

    await waitFor(() => expect(warn).toHaveBeenCalled());
    expect(result.current.nudgeHistory).toHaveLength(1);
  });
});
