import React, { useState } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';

type Props = {
  mode: 'request' | 'reset';
  email?: string;
  initialError?: string;
  onSubmit: (value: string) => Promise<void>;
  onClose: () => void;
};

export function PasswordRecoveryForm({ mode, email, initialError, onSubmit, onClose }: Props) {
  const requesting = mode === 'request';
  const [value, setValue] = useState(requesting ? email ?? '' : '');
  const [confirmation, setConfirmation] = useState('');
  const [message, setMessage] = useState(initialError ?? '');
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (busy) return;
    const input = requesting ? value.trim().toLowerCase() : value;

    if (requesting && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input)) {
      setMessage('Informe um e-mail válido.');
      return;
    }
    if (!requesting && (input.length < 6 || input !== confirmation)) {
      setMessage('Use pelo menos 6 caracteres e confirme a mesma senha.');
      return;
    }

    setBusy(true);
    setMessage('');
    try {
      await onSubmit(input);
      if (requesting) setMessage('Se houver uma conta com esse e-mail, você receberá um link.');
    } catch {
      setMessage(requesting
        ? 'Não foi possível solicitar o link. Tente novamente.'
        : 'Não foi possível redefinir a senha. Tente novamente.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{ gap: 16 }}>
      <Text style={{ color: '#FFFFFF', fontSize: 22, fontWeight: '800' }}>
        {requesting ? 'Recuperar senha' : 'Definir nova senha'}
      </Text>
      <Text style={{ color: '#94A3B8' }}>
        {requesting ? 'Informe seu e-mail e abra o link recebido.' : 'Crie e confirme sua nova senha.'}
      </Text>
      <TextInput
        placeholder={requesting ? 'Seu e-mail' : 'Nova senha'}
        placeholderTextColor="#94A3B8"
        value={value}
        onChangeText={setValue}
        keyboardType={requesting ? 'email-address' : 'default'}
        autoCapitalize="none"
        autoCorrect={false}
        secureTextEntry={!requesting}
        style={inputStyle}
      />
      {!requesting && <TextInput
        placeholder="Confirmar nova senha"
        placeholderTextColor="#94A3B8"
        value={confirmation}
        onChangeText={setConfirmation}
        secureTextEntry
        style={inputStyle}
      />}
      {!!message && <Text accessibilityRole="alert" style={{ color: '#E2E8F0' }}>{message}</Text>}
      <TouchableOpacity accessibilityRole="button" disabled={busy} onPress={() => void submit()}
        style={{ backgroundColor: '#0A84FF', borderRadius: 12, padding: 17, alignItems: 'center', opacity: busy ? 0.6 : 1 }}>

        <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 15 }}>{busy ? 'Aguarde…' : requesting ? 'Enviar link' : 'Salvar nova senha'}</Text>
      </TouchableOpacity>
      <TouchableOpacity accessibilityRole="button" disabled={busy} onPress={onClose}>
        <Text style={actionStyle}>Voltar para o login</Text>
      </TouchableOpacity>
    </View>
  );
}

const inputStyle = { borderRadius: 12, borderWidth: 1, borderColor: '#30394B', padding: 15, color: '#FFFFFF', backgroundColor: '#0A0D14' };
const actionStyle = { color: '#60A5FA', fontWeight: '700' as const, fontSize: 13, paddingVertical: 8, textAlign: 'center' as const };
