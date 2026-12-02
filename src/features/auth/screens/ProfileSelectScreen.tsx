
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Mail, Lock, User } from 'lucide-react-native';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../../../shared/services/supabaseClient';
import { recoveryRedirect } from '../services/accountRecovery';
import { AuthScreenLayout } from './AuthScreenLayout';
import { PasswordRecoveryForm } from './PasswordRecoveryForm';

const AVATAR_COLORS = [
  '#0A84FF',
  '#30D158',
  '#FF9F0A',
  '#BF5AF2',
  '#FF375F',
  '#64D2FF',
];

type Props = {
  initialRecovery?: boolean;
  initialMessage?: string;
  recoveryError?: string;
  onReturnToLogin?: () => void;
  onSuccessfulLogin?: () => void;
};

export const ProfileSelectScreen: React.FC<Props> = ({
  initialRecovery = false, initialMessage = '', recoveryError, onReturnToLogin, onSuccessfulLogin,
}) => {
  const { signInWithEmail, signUpWithEmail } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [selectedColor, setSelectedColor] = useState(AVATAR_COLORS[0]);

  const [isRegistering, setIsRegistering] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(initialMessage);
  const [isRecovering, setIsRecovering] = useState(initialRecovery);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    setError('');
    setMessage('');

    if (!email.trim() || !password) {
      setError('Informe seu e-mail e sua senha.');
      return;
    }

    if (isRegistering) {
      if (!name.trim()) {
        setError('Informe seu nome completo.');
        return;
      }

      if (!email.trim().includes('@')) {
        setError('Informe um e-mail válido.');
        return;
      }

      if (password.length < 6) {
        setError('A senha deve ter pelo menos 6 caracteres.');
        return;
      }

      if (password !== confirmPassword) {
        setError('As senhas não coincidem.');
        return;
      }
    }

    setLoading(true);

    try {
      if (isRegistering) {
        const initials = name
          .trim()
          .split(/\s+/)
          .map((part) => part[0])
          .slice(0, 2)
          .join('')
          .toUpperCase();

        await signUpWithEmail({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          initials,
          avatar_color: selectedColor,
        });

        setMessage(
          'Cadastro realizado! Verifique seu e-mail para confirmar sua conta. Depois, faça login.'
        );

        setIsRegistering(false);
        setPassword('');
        setConfirmPassword('');
      } else {
        await signInWithEmail(
          email.trim().toLowerCase(),
          password
        );
        onSuccessfulLogin?.();
      }
    } catch (e: any) {
      const errorMessage =
        e?.message || 'Não foi possível realizar a operação.';

      if (isRegistering && errorMessage === 'ACCOUNT_ALREADY_EXISTS') {
        setIsRegistering(false);
        setEmail(email.trim().toLowerCase());
        setPassword('');
        setConfirmPassword('');
        setMessage('Já existe uma conta com este e-mail.');
      } else if (errorMessage.includes('PROFILE_NOT_FOUND')) {
        setError('Não encontramos um perfil GymBros vinculado a esta conta.');
      } else if (errorMessage.includes('PROFILE_EMAIL_AMBIGUOUS')) {
        setError('Existem vários perfis com este e-mail. Procure o administrador.');
      } else if (errorMessage.includes('PROFILE_ALREADY_LINKED')) {
        setError('Este perfil já está vinculado a outra conta.');
      } else if (
        errorMessage.includes('EMAIL_NOT_VERIFIED') ||
        errorMessage.includes('Confirme seu e-mail')
      ) {
        setError('Confirme seu e-mail antes de acessar.');
      } else {
        setError(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  const toggleMode = () => {
    setIsRegistering((current) => !current);
    setError('');
    setMessage('');
    setName('');
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setSelectedColor(AVATAR_COLORS[0]);
  };

  if (isRecovering) {
    return (
      <AuthScreenLayout>
        <PasswordRecoveryForm
          mode="request"
          email={email}
          initialError={recoveryError}
          onClose={() => { setIsRecovering(false); onReturnToLogin?.(); }}
          onSubmit={async (address) => {
            if (!supabase) throw new Error('Supabase não configurado.');
            const redirectTo = recoveryRedirect(Platform.OS === 'web' ? window.location.href : undefined);
            const { data: exists, error: lookupError } = await supabase.rpc('recovery_account_exists', { p_email: address });
            if (lookupError || typeof exists !== 'boolean') throw lookupError ?? new Error('Resposta inválida.');
            if (!exists) {
              setEmail(address);
              setPassword('');
              setConfirmPassword('');
              setMessage('');
              setError('E-mail não cadastrado!');
              setIsRegistering(true);
              setIsRecovering(false);
              return;
            }
            const { error: requestError } = await supabase.auth.resetPasswordForEmail(address, { redirectTo });
            if (requestError) throw requestError;
            setEmail(address);
          }}
        />
      </AuthScreenLayout>
    );
  }

  return (
    <AuthScreenLayout>
      <Text style={{ color: '#FFFFFF', fontSize: 22, fontWeight: '800' }}>
        {isRegistering ? 'Criar conta e perfil' : 'Bem-vindo de volta!'}
      </Text>

      <Text style={{ color: '#94A3B8', marginTop: 8, marginBottom: 24 }}>
        {isRegistering
          ? 'Preencha seus dados para começar.'
          : 'Entre com seu e-mail e sua senha.'}
      </Text>

      {isRegistering && (
        <View style={fieldStyle}>
          <User color="#64748B" size={19} />
          <TextInput
            placeholder="Nome completo"
            placeholderTextColor="#64748B"
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
            autoCorrect={false}
            style={inputStyle}
          />
        </View>
      )}

      <View style={fieldStyle}>
        <Mail color="#64748B" size={19} />
        <TextInput
          placeholder="Seu e-mail"
          placeholderTextColor="#64748B"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          style={inputStyle}
        />
      </View>

      <View style={fieldStyle}>
        <Lock color="#64748B" size={19} />
        <TextInput
          placeholder="Sua senha"
          placeholderTextColor="#64748B"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          style={inputStyle}
        />
      </View>

      {isRegistering && (
        <>
          <View style={fieldStyle}>
            <Lock color="#64748B" size={19} />
            <TextInput
              placeholder="Confirmar senha"
              placeholderTextColor="#64748B"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
              autoCapitalize="none"
              style={inputStyle}
            />
          </View>

          <View style={{ marginTop: 8, marginBottom: 24 }}>
            <Text
              style={{
                color: '#FFFFFF',
                fontWeight: '700',
                fontSize: 15,
                marginBottom: 16,
              }}
            >
              Escolha a cor do seu perfil
            </Text>

            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              {AVATAR_COLORS.map((color) => {
                const selected = selectedColor === color;

                return (
                  <TouchableOpacity
                    key={color}
                    onPress={() => setSelectedColor(color)}
                    activeOpacity={0.75}
                    accessibilityRole="radio"
                    accessibilityLabel={`Cor ${color}`}
                    accessibilityState={{ selected }}
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      backgroundColor: color,
                      borderWidth: selected ? 3 : 1,
                      borderColor: selected ? '#FFFFFF' : '#64748B',
                    }}
                  />
                );
              })}
            </View>
          </View>
        </>
      )}

      {!isRegistering && (
        <TouchableOpacity accessibilityRole="button" disabled={loading}
          onPress={() => setIsRecovering(true)} style={{ alignSelf: 'flex-end', marginBottom: 16, paddingVertical: 4 }}>
          <Text style={{ color: '#60A5FA', fontSize: 12, fontWeight: '600' }}>Esqueci minha senha</Text>
        </TouchableOpacity>
      )}

      {!!error && (
        <Text
          accessibilityRole="alert"
          style={{ color: '#FF6B6B', marginBottom: 16, fontSize: 13 }}
        >
          {error}
        </Text>
      )}

      {!!message && (
        <Text
          accessibilityRole="alert"
          style={{ color: '#30D158', marginBottom: 16, fontSize: 13 }}
        >
          {message}
        </Text>
      )}

      <TouchableOpacity
        onPress={handleSubmit}
        disabled={loading}
        accessibilityRole="button"
        style={{
          backgroundColor: '#0A84FF',
          borderRadius: 12,
          padding: 17,
          alignItems: 'center',
          opacity: loading ? 0.6 : 1,
        }}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 15 }}>
            {isRegistering ? 'Criar minha conta' : 'Entrar'}
          </Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        onPress={toggleMode}
        accessibilityRole="button"
        style={{ alignItems: 'center', marginTop: 24 }}
      >
        <Text style={{ color: '#94A3B8', fontSize: 14 }}>
          {isRegistering ? 'Já tem uma conta? ' : 'Ainda não tem conta? '}
          <Text style={{ color: '#0A84FF', fontWeight: '800' }}>
            {isRegistering ? 'Fazer login' : 'Criar conta'}
          </Text>
        </Text>
      </TouchableOpacity>
    </AuthScreenLayout>
  );
};

const fieldStyle = {
  flexDirection: 'row' as const,
  alignItems: 'center' as const,
  backgroundColor: '#0A0D14',
  borderRadius: 12,
  borderWidth: 1,
  borderColor: '#30394B',
  paddingHorizontal: 14,
  marginBottom: 14,
};

const inputStyle = {
  flex: 1,
  color: '#FFFFFF',
  padding: 15,
  fontSize: 15,
};
