import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { createRecoveryClient } from '../../../shared/services/supabaseClient';
import { PasswordRecoveryGate } from '../screens/PasswordRecoveryGate';

const mockSetSession = jest.fn();
const mockUpdateUser = jest.fn();
const mockSignOut = jest.fn();

jest.mock('../../../shared/services/supabaseClient', () => ({
  createRecoveryClient: jest.fn(),
}));

jest.mock('../screens/ProfileSelectScreen', () => ({
  ProfileSelectScreen: (props: { initialMessage?: string; recoveryError?: string }) =>
    props.initialMessage ?? props.recoveryError ?? null,
}));

describe('link de recuperação na web', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    jest.mocked(createRecoveryClient).mockReturnValue({
      auth: { setSession: mockSetSession, updateUser: mockUpdateUser, signOut: mockSignOut },
    } as unknown as ReturnType<typeof createRecoveryClient>);
  });

  afterEach(() => window.history.replaceState(null, '', '/'));

  it('valida a sessão, limpa a URL e salva a nova senha', async () => {
    window.history.replaceState(null, '', '/GymBros/?auth=recovery#type=recovery&access_token=a&refresh_token=b');
    mockSetSession.mockResolvedValue({ data: { session: {} }, error: null });
    mockUpdateUser.mockResolvedValue({ error: null });
    mockSignOut.mockResolvedValue({ error: null });
    render(<PasswordRecoveryGate>Aplicativo</PasswordRecoveryGate>);

    expect(await screen.findByText('Definir nova senha')).toBeTruthy();
    expect(mockSetSession).toHaveBeenCalledWith({ access_token: 'a', refresh_token: 'b' });
    expect(window.location.pathname).toBe('/GymBros/');
    expect(window.location.search + window.location.hash).toBe('');
    fireEvent.change(screen.getByPlaceholderText('Nova senha'), { target: { value: 'senha123' } });
    fireEvent.change(screen.getByPlaceholderText('Confirmar nova senha'), { target: { value: 'senha123' } });
    fireEvent.click(screen.getByText('Salvar nova senha'));

    expect(await screen.findByText('Senha atualizada. Entre com sua nova senha.')).toBeTruthy();
    expect(mockUpdateUser).toHaveBeenCalledWith({ password: 'senha123' });
  });

  it('direciona um link vencido para nova solicitação', async () => {
    window.history.replaceState(null, '', '/GymBros/?auth=recovery#error_code=otp_expired');
    render(<PasswordRecoveryGate>Aplicativo</PasswordRecoveryGate>);

    expect(await screen.findByText('Este link é inválido ou expirou. Solicite outro.')).toBeTruthy();
    expect(mockSetSession).not.toHaveBeenCalled();
  });
});
