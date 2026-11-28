import * as Speech from 'expo-speech';
import { SpeechService } from '../services/speechService';

jest.mock('expo-speech', () => ({
  speak: jest.fn(),
  stop: jest.fn(),
}));

describe('SpeechService completion callback', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('notifies when the platform speech finishes', () => {
    const onDone = jest.fn();
    SpeechService.speak('Preview fallback', { onDone });

    const speechOptions = (Speech.speak as jest.Mock).mock.calls[0][1];
    speechOptions.onDone();

    expect(onDone).toHaveBeenCalledTimes(1);
  });
});
