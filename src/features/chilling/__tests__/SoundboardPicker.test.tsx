import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useChilling } from '../context/ChillingContext';
import { MEME_SOUNDBOARD } from '../data/soundboardData';
import { AudioService } from '../services/audioService';
import { SoundboardPicker } from '../components/SoundboardPicker';

jest.mock('../context/ChillingContext', () => ({
  useChilling: jest.fn(),
}));

jest.mock('../services/audioService', () => ({
  AudioService: {
    playUrl: jest.fn().mockResolvedValue(true),
    stop: jest.fn().mockResolvedValue(undefined),
  },
}));

jest.mock('lucide-react-native', () => ({
  Volume2: () => null,
  Music: () => null,
  Send: () => null,
  Link: () => null,
  Search: () => null,
  Play: () => null,
  Pause: () => null,
}));

const mockSendNudge = jest.fn();
const mockUseChilling = useChilling as jest.MockedFunction<typeof useChilling>;
const mockPlayUrl = jest.mocked(AudioService.playUrl);
const mockStop = jest.mocked(AudioService.stop);

describe('SoundboardPicker audio preview lifecycle', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPlayUrl.mockResolvedValue(true);
    mockStop.mockResolvedValue(undefined);
    mockSendNudge.mockResolvedValue(undefined);
    mockUseChilling.mockReturnValue({
      nudgeHistory: [],
      activeIncomingNudge: null,
      sendNudge: mockSendNudge,
      dismissIncomingNudge: jest.fn(),
    });
  });

  it('stops the current preview when its play button is pressed again', async () => {
    const meme = MEME_SOUNDBOARD[0];
    render(<SoundboardPicker />);

    fireEvent.click(screen.getByLabelText(`Ouvir preview de ${meme.name}`));
    fireEvent.click(screen.getByLabelText(`Parar preview de ${meme.name}`));

    await waitFor(() => expect(mockStop).toHaveBeenCalledTimes(1));
    expect(mockPlayUrl).toHaveBeenCalledTimes(1);
  });

  it('replaces the current preview when another audio is selected', () => {
    const firstMeme = MEME_SOUNDBOARD[0];
    const secondMeme = MEME_SOUNDBOARD[1];
    render(<SoundboardPicker />);

    fireEvent.click(screen.getByLabelText(`Ouvir preview de ${firstMeme.name}`));
    fireEvent.click(screen.getByLabelText(`Ouvir preview de ${secondMeme.name}`));

    expect(mockPlayUrl).toHaveBeenNthCalledWith(
      1,
      firstMeme.url,
      firstMeme.name,
      expect.any(Function),
    );
    expect(mockPlayUrl).toHaveBeenNthCalledWith(
      2,
      secondMeme.url,
      secondMeme.name,
      expect.any(Function),
    );
  });

  it('clears the active preview when playback finishes naturally', () => {
    const meme = MEME_SOUNDBOARD[0];
    render(<SoundboardPicker />);

    fireEvent.click(screen.getByLabelText(`Ouvir preview de ${meme.name}`));
    const onFinished = mockPlayUrl.mock.calls[0][2];
    act(() => onFinished?.());

    expect(screen.getByLabelText(`Ouvir preview de ${meme.name}`)).toBeTruthy();
  });

  it('stops a preview before sending a soundboard meme', async () => {
    const meme = MEME_SOUNDBOARD[0];
    render(<SoundboardPicker />);

    fireEvent.click(screen.getByLabelText(`Ouvir preview de ${meme.name}`));
    fireEvent.click(screen.getByLabelText(`Enviar ${meme.name}`));

    await waitFor(() => expect(mockSendNudge).toHaveBeenCalled());
    expect(mockStop.mock.invocationCallOrder[0]).toBeLessThan(
      mockSendNudge.mock.invocationCallOrder[0],
    );
  });

  it('stops a preview before sending a custom audio URL', async () => {
    const meme = MEME_SOUNDBOARD[0];
    render(<SoundboardPicker />);

    fireEvent.click(screen.getByLabelText(`Ouvir preview de ${meme.name}`));
    fireEvent.change(
      screen.getByPlaceholderText('Cole a URL do áudio MP3 (ex: myinstants.com/...)'),
      { target: { value: 'https://example.com/custom.mp3' } },
    );
    fireEvent.click(screen.getByText('DISPARAR ÁUDIO MEME'));

    await waitFor(() => expect(mockSendNudge).toHaveBeenCalled());
    expect(mockStop.mock.invocationCallOrder[0]).toBeLessThan(
      mockSendNudge.mock.invocationCallOrder[0],
    );
  });
});
