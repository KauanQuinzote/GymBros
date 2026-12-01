
/**
 * @jest-environment jsdom
 */
import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ProfileSelectScreen } from '../screens/ProfileSelectScreen';
import { useAuth } from '../context/AuthContext';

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
