import { createAudioPlayer, AudioPlayer, setAudioModeAsync } from 'expo-audio';
import { SpeechService } from './speechService';

let currentPlayer: AudioPlayer | null = null;
let playbackGeneration = 0;

const stopCurrentAudio = () => {
  SpeechService.stop();
  if (currentPlayer) {
    try {
      currentPlayer.pause();
      currentPlayer.remove();
    } catch (err) {
      // Ignora erros de descarte
    }
    currentPlayer = null;
  }
};

export const TACO_BELL_SOUND_URL = 'https://www.myinstants.com/media/sounds/taco-bell-bong-sfx.mp3';

export const AudioService = {
  /**
   * Reproduz um arquivo de áudio remoto (MP3/WAV) via expo-audio.
   * Se a URL falhar ou estiver ausente, executa o SpeechService (TTS) como fallback.
   */
  async playUrl(
    url?: string | null,
    fallbackText?: string,
    onFinished?: () => void,
  ): Promise<boolean> {
    const requestGeneration = ++playbackGeneration;
    stopCurrentAudio();

    if (!url) {
      if (fallbackText) SpeechService.speak(fallbackText, { onDone: onFinished });
      return false;
    }

    try {
      if (setAudioModeAsync) {
        await setAudioModeAsync({
          playsInSilentMode: true,
          interruptionMode: 'duckOthers',
        }).catch(() => {});
      }

      if (requestGeneration !== playbackGeneration) return false;

      const player = createAudioPlayer({ uri: url });
      currentPlayer = player;

      player.addListener('playbackStatusUpdate', (status) => {
        if (status.didJustFinish) {
          player.remove();
          if (currentPlayer === player) {
            currentPlayer = null;
            onFinished?.();
          }
        }
      });

      player.play();
      return true;
    } catch (error) {
      if (requestGeneration !== playbackGeneration) return false;
      console.warn('Failed to load audio via expo-audio, falling back to TTS:', error);
      if (fallbackText) SpeechService.speak(fallbackText, { onDone: onFinished });
      return false;
    }
  },

  /**
   * Toca o som oficial do Taco Bell para notificações/gatilhos do sistema.
   */
  async playTacoBell(): Promise<boolean> {
    return this.playUrl(TACO_BELL_SOUND_URL, 'Atenção!');
  },

  /**
   * Interrompe qualquer áudio ou fala em andamento e libera os recursos.
   */
  async stop(): Promise<void> {
    playbackGeneration += 1;
    stopCurrentAudio();
  },
};

