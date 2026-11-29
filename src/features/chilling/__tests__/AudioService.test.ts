import { AudioService } from '../services/audioService';
import { SpeechService } from '../services/speechService';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';

const mockPlayerInstance = {
  play: jest.fn(),
  pause: jest.fn(),
  remove: jest.fn(),
  addListener: jest.fn(),
};

jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(() => mockPlayerInstance),
  setAudioModeAsync: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../services/speechService', () => ({
  SpeechService: {
    speak: jest.fn(),
    stop: jest.fn(),
  },
}));

describe('AudioService - expo-audio Player & TTS Fallback (Subagent Tester TDD)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should play remote audio URL using expo-audio createAudioPlayer', async () => {
    const testUrl = 'https://www.myinstants.com/media/sounds/999-social-credit-siren.mp3';

    const result = await AudioService.playUrl(testUrl);

    expect(result).toBe(true);
    expect(createAudioPlayer).toHaveBeenCalledWith({ uri: testUrl });
    expect(mockPlayerInstance.play).toHaveBeenCalled();
  });

  it('should stop the current player before starting another URL', async () => {
    await AudioService.playUrl('https://example.com/first.mp3');
    const pauseCallsBeforeNextPlayback = mockPlayerInstance.pause.mock.calls.length;
    const removeCallsBeforeNextPlayback = mockPlayerInstance.remove.mock.calls.length;
    const playerCreationsBeforeNextPlayback = (createAudioPlayer as jest.Mock).mock.calls.length;

    await AudioService.playUrl('https://example.com/second.mp3');

    expect(mockPlayerInstance.pause).toHaveBeenCalledTimes(pauseCallsBeforeNextPlayback + 1);
    expect(mockPlayerInstance.remove).toHaveBeenCalledTimes(removeCallsBeforeNextPlayback + 1);
    expect(createAudioPlayer).toHaveBeenCalledTimes(playerCreationsBeforeNextPlayback + 1);
    expect(
      mockPlayerInstance.remove.mock.invocationCallOrder[removeCallsBeforeNextPlayback],
    ).toBeLessThan(
      (createAudioPlayer as jest.Mock).mock.invocationCallOrder[playerCreationsBeforeNextPlayback],
    );
  });

  it('should fallback to SpeechService.speak if audio_url is invalid or fails to load', async () => {
    (createAudioPlayer as jest.Mock).mockImplementationOnce(() => {
      throw new Error('Network error loading audio');
    });

    const fallbackText = 'Provocação de emergência';
    const onFinished = jest.fn();
    const result = await AudioService.playUrl(
      'https://invalid-url.com/broken.mp3',
      fallbackText,
      onFinished,
    );

    expect(result).toBe(false);
    expect(SpeechService.speak).toHaveBeenCalledWith(fallbackText, { onDone: onFinished });
    (SpeechService.speak as jest.Mock).mock.calls[0][1].onDone();
    expect(onFinished).toHaveBeenCalledTimes(1);
  });

  it('should stop and remove active audio playback cleanly', async () => {
    await AudioService.playUrl('https://www.myinstants.com/media/sounds/mlg-airhorn.mp3');
    await AudioService.stop();

    expect(mockPlayerInstance.pause).toHaveBeenCalled();
    expect(mockPlayerInstance.remove).toHaveBeenCalled();
    expect(SpeechService.stop).toHaveBeenCalled();
  });

  it('should notify when the active audio finishes naturally', async () => {
    const onFinished = jest.fn();
    await AudioService.playUrl(
      'https://www.myinstants.com/media/sounds/mlg-airhorn.mp3',
      undefined,
      onFinished,
    );

    const playbackStatusListener = mockPlayerInstance.addListener.mock.calls[0][1];
    playbackStatusListener({ didJustFinish: true });

    expect(onFinished).toHaveBeenCalledTimes(1);
    expect(mockPlayerInstance.remove).toHaveBeenCalled();
  });

  it('should not start playback if stopped while audio mode is being prepared', async () => {
    let resumeAudioMode!: () => void;
    (setAudioModeAsync as jest.Mock).mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          resumeAudioMode = resolve;
        }),
    );

    const playback = AudioService.playUrl('https://example.com/audio.mp3');
    await Promise.resolve();
    expect(setAudioModeAsync).toHaveBeenCalled();

    await AudioService.stop();
    resumeAudioMode();

    await expect(playback).resolves.toBe(false);
    expect(createAudioPlayer).not.toHaveBeenCalled();
  });
});
