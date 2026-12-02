import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { OneViewInbox } from '../OneViewInbox';
import { listReceivedOneViewPhotos } from '../receivedOneViewPhotos';
import { useAuth } from '../../auth';
import { consumeOneViewPhoto, openOneViewPhoto } from '../viewOneViewPhoto';

jest.mock('../viewOneViewPhoto', () => ({ openOneViewPhoto: jest.fn(), consumeOneViewPhoto: jest.fn() }));
jest.mock('../../auth', () => ({ useAuth: jest.fn() }));
jest.mock('../receivedOneViewPhotos', () => ({ listReceivedOneViewPhotos: jest.fn() }));
jest.mock('../../../shared/services/supabaseClient', () => ({ isSupabaseConfigured: true }));

const auth = jest.mocked(useAuth);
const list = jest.mocked(listReceivedOneViewPhotos);

beforeEach(() => {
  jest.resetAllMocks();
  auth.mockReturnValue({
    activeProfile: { id: 'recipient' },
    profiles: [{ id: 'sender', name: 'Ana' }],
  } as ReturnType<typeof useAuth>);
});

it('carrega o aviso para o destinatário e mostra quem enviou', async () => {
  list.mockResolvedValue([{ id: 'delivery', sender_id: 'sender' }]);
  render(<OneViewInbox />);

  expect(await screen.findByText('Ana enviou uma foto de visualização única.')).toBeTruthy();
  expect(list).toHaveBeenCalledWith('recipient');
});

it('não consulta avisos quando não existe perfil ativo', () => {
  auth.mockReturnValue({ activeProfile: null, profiles: [] } as unknown as ReturnType<typeof useAuth>);
  render(<OneViewInbox />);

  expect(list).not.toHaveBeenCalled();
});

it('permite tentar novamente quando a consulta falha', async () => {
  list.mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce([{ id: 'delivery', sender_id: 'sender' }]);
  render(<OneViewInbox />);

  fireEvent.click(await screen.findByText('Tentar novamente'));
  expect(await screen.findByText('Ana enviou uma foto de visualização única.')).toBeTruthy();
});


it('abre a foto sob demanda e registra o consumo ao fechar', async () => {
  list.mockResolvedValue([{ id: 'delivery', sender_id: 'sender' }]);
  jest.mocked(openOneViewPhoto).mockResolvedValue({ url: 'https://example.com/photo', deadline: Date.now() + 10000 });
  jest.mocked(consumeOneViewPhoto).mockResolvedValue(undefined);
  render(<OneViewInbox />);

  fireEvent.click(await screen.findByText('Abrir foto'));
  expect(openOneViewPhoto).toHaveBeenCalledWith('delivery');
  expect(consumeOneViewPhoto).not.toHaveBeenCalled();
  await screen.findByLabelText('Foto de visualização única');

  fireEvent.click(screen.getByText('Fechar'));
  expect(consumeOneViewPhoto).toHaveBeenCalledWith('delivery');
  expect(screen.queryByText('Abrir foto')).toBeNull();
});

it('não oferece nova tentativa quando o servidor ainda não tem a tabela de fotos', async () => {
  list.mockRejectedValue({ code: 'PGRST205' });
  render(<OneViewInbox />);

  expect(await screen.findByText('As fotos de visualização única ainda não estão habilitadas no servidor.')).toBeTruthy();
  expect(screen.queryByText('Tentar novamente')).toBeNull();
});

it('não mostra um erro quando a lista de fotos está vazia', async () => {
  list.mockResolvedValue([]);
  await act(async () => { render(<OneViewInbox />); });

  expect(list).toHaveBeenCalledWith('recipient');
  expect(screen.queryByText('Fotos recebidas')).toBeNull();
  expect(screen.queryByText('Tentar novamente')).toBeNull();
});
