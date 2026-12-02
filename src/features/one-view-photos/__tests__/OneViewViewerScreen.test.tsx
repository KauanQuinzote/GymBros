import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { AppState } from 'react-native';
import { OneViewViewerScreen } from '../OneViewViewerScreen';

const url = 'https://example.com/photo';

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

it('consome a foto uma vez ao fechar', () => {
  const onClose = jest.fn();
  render(<OneViewViewerScreen url={url} deadline={Date.now() + 10000} onClose={onClose} />);
  expect(screen.getByLabelText('Foto de visualização única')).toBeTruthy();
  fireEvent.click(screen.getByText('Fechar'));
  expect(onClose).toHaveBeenCalledTimes(1);
  expect(screen.queryByLabelText('Foto de visualização única')).toBeNull();
});

it('oculta e consome a foto ao terminar o prazo', () => {
  jest.useFakeTimers();
  const onClose = jest.fn();
  render(<OneViewViewerScreen url={url} deadline={Date.now() + 10000} onClose={onClose} />);
  act(() => jest.advanceTimersByTime(9999));
  expect(onClose).not.toHaveBeenCalled();
  act(() => jest.advanceTimersByTime(1));
  expect(onClose).toHaveBeenCalledTimes(1);
  expect(screen.queryByLabelText('Foto de visualização única')).toBeNull();
});

it('consome ao sair do primeiro plano', () => {
  let changeState: (state: 'background') => void = () => {};
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_, listener) => {
    changeState = listener;
    return { remove: jest.fn() };
  });
  const onClose = jest.fn();
  render(<OneViewViewerScreen url={url} deadline={Date.now() + 10000} onClose={onClose} />);
  act(() => changeState('background'));
  expect(onClose).toHaveBeenCalledTimes(1);
  expect(screen.queryByLabelText('Foto de visualização única')).toBeNull();
});
