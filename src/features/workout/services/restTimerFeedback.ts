import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import * as Haptics from 'expo-haptics';

const timerEndSound = require('../../../../assets/sounds/taco-bell.wav');

export interface RestTimerFeedbackPreferences {
  soundEnabled: boolean;
  hapticsEnabled: boolean;
}

export const RestTimerFeedbackService = {
  async playCompletionFeedback(
    settings: RestTimerFeedbackPreferences,
  ): Promise<void> {
    if (settings.hapticsEnabled) {
      try {
        await Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        );
      } catch (error) {
        console.warn('Falha ao reproduzir feedback tátil do timer:', error);
      }
    }

    if (!settings.soundEnabled) return;

    try {
      await setAudioModeAsync({
        playsInSilentMode: true,
        interruptionMode: 'duckOthers',
      }).catch(() => {});

      const player = createAudioPlayer(timerEndSound);
      player.play();
    } catch (error) {
      console.warn('Falha ao reproduzir o som do timer:', error);
    }
  },
};
