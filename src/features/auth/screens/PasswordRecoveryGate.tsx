import React, { useEffect, useRef, useState } from 'react';
import { Linking, Platform, Text } from 'react-native';
import { createRecoveryClient } from '../../../shared/services/supabaseClient';
import { parseRecoveryLink } from '../services/accountRecovery';
import { ProfileSelectScreen } from './ProfileSelectScreen';
import { AuthScreenLayout } from './AuthScreenLayout';
import { PasswordRecoveryForm } from './PasswordRecoveryForm';

type State =
  | { kind: 'checking' | 'invalid' | 'complete' }
  | { kind: 'reset'; client: NonNullable<ReturnType<typeof createRecoveryClient>> };

export function PasswordRecoveryGate({ children }: React.PropsWithChildren) {
  const [state, setState] = useState<State | null>(null);
  const lastLink = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    let attempt = 0;
    async function open(url: string | null | undefined) {
      if (!active || !url || lastLink.current === url) return;
      const link = parseRecoveryLink(url);
      if (link === null) return;
      lastLink.current = url;
      const current = ++attempt;
      if (Platform.OS === 'web') {
        const cleanUrl = new URL(window.location.href);
        cleanUrl.searchParams.delete('auth');
        cleanUrl.hash = '';
        window.history.replaceState(window.history.state, '', cleanUrl.href);
      }
      if (link === 'invalid') {
        setState({ kind: 'invalid' });
        return;
      }

      setState({ kind: 'checking' });
      try {
        const client = createRecoveryClient();
        if (!client) throw new Error('Supabase não configurado.');
        const { data, error } = await client.auth.setSession(link);
        if (error || !data.session) throw error ?? new Error('Sessão ausente.');
        if (active && current === attempt) setState({ kind: 'reset', client });
      } catch {
        if (active && current === attempt) setState({ kind: 'invalid' });
      }
    }

    if (Platform.OS === 'web') {
      void open(window.location.href);
      return () => { active = false; };
    }
    const subscription = Linking.addEventListener('url', ({ url }) => { void open(url); });
    void Linking.getInitialURL().then((url) => {
      if (attempt === 0) void open(url);
    }, () => undefined);
    return () => { active = false; subscription.remove(); };
  }, []);

  if (!state) return <>{children}</>;
  if (state.kind === 'checking') {
    return <Text accessibilityRole="alert" style={{ color: '#FFFFFF', padding: 28 }}>Validando link…</Text>;
  }
  if (state.kind !== 'reset') {
    return <ProfileSelectScreen
      key={state.kind}
      initialRecovery={state.kind !== 'complete'}
      initialMessage={state.kind === 'complete' ? 'Senha atualizada. Entre com sua nova senha.' : undefined}
      recoveryError={state.kind === 'invalid' ? 'Este link é inválido ou expirou. Solicite outro.' : undefined}
      onReturnToLogin={() => setState(null)}
      onSuccessfulLogin={() => setState(null)}
    />;
  }

  return (
    <AuthScreenLayout>
      <PasswordRecoveryForm
        mode="reset"
        onClose={() => {
          void state.client.auth.signOut({ scope: 'local' }).catch(() => undefined);
          setState(null);
        }}
        onSubmit={async (password) => {
          const { error } = await state.client.auth.updateUser({ password });
          if (error?.status === 401 || error?.code === 'session_not_found') {
            setState({ kind: 'invalid' });
            return;
          }
          if (error) throw error;
          await state.client.auth.signOut({ scope: 'local' }).catch(() => undefined);
          setState({ kind: 'complete' });
        }}
      />
    </AuthScreenLayout>
  );
}
