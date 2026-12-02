import React from 'react';
import { Platform } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { OneViewCameraModal } from '../OneViewCameraModal';
import { captureOneViewPhoto } from '../expoPhotoCapture';

jest.mock('../expoPhotoCapture', () => ({ captureOneViewPhoto: jest.fn() }));

const capture = jest.mocked(captureOneViewPhoto);
const first = { uri: 'file:///first.jpg' };
const second = { uri: 'file:///second.jpg' };

beforeEach(() => {
  capture.mockReset();
  jest.replaceProperty(Platform, 'OS', 'android');
});
afterEach(() => jest.restoreAllMocks());

it('revisa a foto, permite trocar pela galeria e confirma apenas a foto escolhida', async () => {
  capture.mockResolvedValueOnce(first).mockResolvedValueOnce(second);
  const onConfirm = jest.fn().mockResolvedValue(undefined);
  render(<OneViewCameraModal onCancel={jest.fn()} onConfirm={onConfirm} />);

  fireEvent.click(screen.getByText('Tirar foto'));
  await screen.findByLabelText('Prévia da foto');
  expect(capture).toHaveBeenCalledWith('camera');
  expect(onConfirm).not.toHaveBeenCalled();

  await act(async () => { fireEvent.click(screen.getByText('Escolher da galeria')); });
  expect(capture).toHaveBeenLastCalledWith('gallery');
  fireEvent.click(await screen.findByText('Confirmar envio'));
  await screen.findByText('Foto enviada');
  expect(onConfirm).toHaveBeenCalledWith(second);
});

it('mantém a foto anterior se a troca for cancelada e permite sair sem enviar', async () => {
  capture.mockResolvedValueOnce(first).mockResolvedValueOnce(null);
  const onConfirm = jest.fn();
  const onCancel = jest.fn();
  render(<OneViewCameraModal onCancel={onCancel} onConfirm={onConfirm} />);

  fireEvent.click(screen.getByText('Tirar foto'));
  await screen.findByLabelText('Prévia da foto');
  await act(async () => { fireEvent.click(screen.getByText('Escolher da galeria')); });
  await screen.findByText('Confirmar envio');
  expect(screen.getByLabelText('Prévia da foto')).toBeTruthy();
  fireEvent.click(screen.getByText('Cancelar'));
  expect(onCancel).toHaveBeenCalledTimes(1);
  expect(onConfirm).not.toHaveBeenCalled();
});

it('exibe o erro de envio e permite tentar novamente com a mesma foto', async () => {
  capture.mockResolvedValue(first);
  const onConfirm = jest.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(undefined);
  render(<OneViewCameraModal onCancel={jest.fn()} onConfirm={onConfirm} />);

  fireEvent.click(screen.getByText('Tirar foto'));
  fireEvent.click(await screen.findByText('Confirmar envio'));
  await screen.findByRole('alert');
  fireEvent.click(screen.getByText('Confirmar envio'));

  await screen.findByText('Foto enviada');
  expect(onConfirm.mock.calls).toEqual([[first], [first]]);
});
