import * as Haptics from 'expo-haptics';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { RestTimerFeedbackService } from '../services/restTimerFeedback';

jest.mock('expo-haptics', () => ({
  NotificationFeedbackType: { Success: 'success' },
  notificationAsync: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(),
  setAudioModeAsync: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../../../../assets/sounds/taco-bell.wav', () => 'timer-end-sound', {
  virtual: true,
});

describe('RestTimerFeedbackService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('plays sound and haptic when both preferences are enabled', async () => {
    const player = { play: jest.fn(), remove: jest.fn() };
    (createAudioPlayer as jest.Mock).mockReturnValue(player);

    await RestTimerFeedbackService.playCompletionFeedback({
      soundEnabled: true,
      hapticsEnabled: true,
    });

    expect(Haptics.notificationAsync).toHaveBeenCalledWith(
      Haptics.NotificationFeedbackType.Success,
    );
    expect(createAudioPlayer).toHaveBeenCalledWith('timer-end-sound');
    expect(player.play).toHaveBeenCalled();
  });

  it('does not play sound when sound is disabled', async () => {
    await RestTimerFeedbackService.playCompletionFeedback({
      soundEnabled: false,
      hapticsEnabled: true,
    });

    expect(createAudioPlayer).not.toHaveBeenCalled();
  });

  it('does not trigger haptic when haptics are disabled', async () => {
    await RestTimerFeedbackService.playCompletionFeedback({
      soundEnabled: false,
      hapticsEnabled: false,
    });

    expect(Haptics.notificationAsync).not.toHaveBeenCalled();
  });

  it('does not fail when audio setup throws', async () => {
    (setAudioModeAsync as jest.Mock).mockRejectedValueOnce(new Error('audio unavailable'));

    await expect(
      RestTimerFeedbackService.playCompletionFeedback({
        soundEnabled: true,
        hapticsEnabled: false,
      }),
    ).resolves.toBeUndefined();
  });
});
