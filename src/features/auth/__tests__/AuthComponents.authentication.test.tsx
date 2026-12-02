
/**
 * @jest-environment jsdom
 */
import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ProfileSelectScreen } from '../screens/ProfileSelectScreen';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../../../shared/services/supabaseClient';

jest.mock('../../../shared/services/supabaseClient', () => ({
  supabase: { rpc: jest.fn(), auth: { resetPasswordForEmail: jest.fn() } },
}));

jest.mock('../context/AuthContext', () => ({
  useAuth: jest.fn(),
}));

jest.mock('lucide-react-native', () => ({
  Dumbbell: () => null,
  Mail: () => null,
  Lock: () => null,
  User: () => null,
}));

const mockSignUp = jest.fn();
const mockSignIn = jest.fn();

describe('Autenticação - cadastro unificado', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    jest.mocked(useAuth).mockReturnValue({
      signUpWithEmail: mockSignUp,
      signInWithEmail: mockSignIn,
    } as any);
  });

  it('exibe login por e-mail e senha', () => {
    render(<ProfileSelectScreen />);

    expect(screen.getByPlaceholderText('Seu e-mail')).toBeTruthy();
    expect(screen.getByPlaceholderText('Sua senha')).toBeTruthy();
    expect(screen.getByText('Entrar')).toBeTruthy();
  });

  it('permite alternar entre login e criação de conta', () => {
    render(<ProfileSelectScreen />);

    fireEvent.click(screen.getByText('Criar conta'));

    expect(screen.getByText('Criar minha conta')).toBeTruthy();
    expect(screen.getByPlaceholderText('Nome completo')).toBeTruthy();
  });

  it('valida e-mail e senha obrigatórios', async () => {
    render(<ProfileSelectScreen />);

    fireEvent.click(screen.getByText('Entrar'));

    expect(
      await screen.findByText('Informe seu e-mail e sua senha.')
    ).toBeTruthy();

    expect(mockSignIn).not.toHaveBeenCalled();
  });

  it('envia os dados do cadastro com a cor selecionada', async () => {
    mockSignUp.mockResolvedValue(undefined);

    render(<ProfileSelectScreen />);

    fireEvent.click(screen.getByText('Criar conta'));

    fireEvent.change(screen.getByPlaceholderText('Nome completo'), {
      target: { value: 'Ana Silva' },
    });

    fireEvent.change(screen.getByPlaceholderText('Seu e-mail'), {
      target: { value: 'ana@example.com' },
    });

    fireEvent.change(screen.getByPlaceholderText('Sua senha'), {
      target: { value: 'senha123' },
    });

    fireEvent.change(screen.getByPlaceholderText('Confirmar senha'), {
      target: { value: 'senha123' },
    });

    fireEvent.click(screen.getByLabelText('Cor #30D158'));

    fireEvent.click(screen.getByText('Criar minha conta'));

    await waitFor(() => {
      expect(mockSignUp).toHaveBeenCalledWith({
        name: 'Ana Silva',
        email: 'ana@example.com',
        password: 'senha123',
        initials: 'AS',
        avatar_color: '#30D158',
      });
    });

    expect(
      await screen.findByText(
        'Cadastro realizado! Verifique seu e-mail para confirmar sua conta. Depois, faça login.'
      )
    ).toBeTruthy();
  });

  it('redireciona cadastro existente para login e preserva apenas o e-mail', async () => {
    mockSignUp.mockRejectedValueOnce(new Error('ACCOUNT_ALREADY_EXISTS'));
    render(<ProfileSelectScreen />);
    fireEvent.click(screen.getByText('Criar conta'));
    fireEvent.change(screen.getByPlaceholderText('Nome completo'), { target: { value: 'Ana Silva' } });
    fireEvent.change(screen.getByPlaceholderText('Seu e-mail'), { target: { value: 'ANA@example.com' } });
    fireEvent.change(screen.getByPlaceholderText('Sua senha'), { target: { value: 'senha123' } });
    fireEvent.change(screen.getByPlaceholderText('Confirmar senha'), { target: { value: 'senha123' } });
    fireEvent.click(screen.getByText('Criar minha conta'));

    expect(await screen.findByText('Já existe uma conta com este e-mail.')).toBeTruthy();
    expect((screen.getByPlaceholderText('Seu e-mail') as HTMLInputElement).value).toBe('ana@example.com');
    expect((screen.getByPlaceholderText('Sua senha') as HTMLInputElement).value).toBe('');
    fireEvent.click(screen.getByText('Esqueci minha senha'));
    expect((screen.getByPlaceholderText('Seu e-mail') as HTMLInputElement).value).toBe('ana@example.com');
  });

  it('permite solicitar recuperação ao abrir diretamente o login', async () => {
    jest.mocked(supabase!.rpc).mockResolvedValueOnce({ data: true, error: null, success: true, count: null, status: 200, statusText: 'OK' });
    jest.mocked(supabase!.auth.resetPasswordForEmail).mockResolvedValue({ data: {}, error: null });
    render(<ProfileSelectScreen />);
    fireEvent.click(screen.getByText('Esqueci minha senha'));
    fireEvent.change(screen.getByPlaceholderText('Seu e-mail'), { target: { value: 'ANA@example.com' } });
    fireEvent.click(screen.getByText('Enviar link'));

    expect(await screen.findByText('Se houver uma conta com esse e-mail, você receberá um link.')).toBeTruthy();
    expect(screen.queryByText('Definir nova senha')).toBeNull();
    expect(supabase!.auth.resetPasswordForEmail).toHaveBeenCalledWith('ana@example.com', {
      redirectTo: expect.stringContaining('?auth=recovery'),
    });
    expect(screen.queryByText('Criar conta')).toBeNull();
  });

  it('abre o cadastro com o endereço preenchido quando a API confirma que a conta não existe', async () => {
    jest.mocked(supabase!.rpc).mockResolvedValueOnce({ data: false, error: null, success: true, count: null, status: 200, statusText: 'OK' });
    render(<ProfileSelectScreen />);
    fireEvent.click(screen.getByText('Esqueci minha senha'));
    fireEvent.change(screen.getByPlaceholderText('Seu e-mail'), { target: { value: 'NOVO@example.com' } });
    fireEvent.click(screen.getByText('Enviar link'));
    expect(await screen.findByText('E-mail não cadastrado!')).toBeTruthy();
    expect(supabase!.rpc).toHaveBeenCalledWith('recovery_account_exists', { p_email: 'novo@example.com' });
    expect(supabase!.auth.resetPasswordForEmail).not.toHaveBeenCalled();
    expect(screen.getByText('Criar minha conta')).toBeTruthy();
    expect((screen.getByPlaceholderText('Seu e-mail') as HTMLInputElement).value).toBe('novo@example.com');
  });

  it('realiza login com e-mail e senha', async () => {
    mockSignIn.mockResolvedValue(undefined);

    render(<ProfileSelectScreen />);

    fireEvent.change(screen.getByPlaceholderText('Seu e-mail'), {
      target: { value: 'ana@example.com' },
    });

    fireEvent.change(screen.getByPlaceholderText('Sua senha'), {
      target: { value: 'senha123' },
    });

    fireEvent.click(screen.getByText('Entrar'));

    await waitFor(() => {
      expect(mockSignIn).toHaveBeenCalledWith(
        'ana@example.com',
        'senha123'
      );
    });
  });
});
