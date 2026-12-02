import { useEffect, useMemo, useRef, useState } from 'react';
import { BroProfile } from '../../../shared/types';
import { isSupabaseConfigured, supabase } from '../../../shared/services/supabaseClient';
import type { BroPresenceState, PartnerPresenceStatus } from '../context/AuthContext';
import { collectOnlineBros, presenceTopics } from '../domain/collectOnlineBros';

type Tracked = { status: PartnerPresenceStatus; extra: Partial<BroPresenceState> };

const logPresence = async (body: Record<string, unknown>) => {
  try {
    await supabase?.functions?.invoke('presence-logger', { body });
  } catch (err) {
    console.warn('Presence logger invocation failed:', err);
  }
};

/**
 * Presença em tempo real em todas as comunidades do bro, um canal por comunidade. Só abre e fecha os
 * canais que mudaram: trocar a comunidade ativa ou ganhar pontos não derruba a conexão.
 */
export const useBroPresence = (
  activeProfile: BroProfile | null,
  profiles: BroProfile[],
  communityIds: string[]
) => {
  const [byTopic, setByTopic] = useState<Record<string, any[]>>({});
  const channels = useRef(new Map<string, any>());
  /** Canais conectados: os demais recebem o status atual quando conectarem. */
  const joined = useRef(new Set<string>());
  /** O cliente reaproveita o canal enquanto ele está saindo: reabrir o mesmo espera a saída terminar. */
  const closing = useRef(new Map<string, Promise<unknown>>());
  const wanted = useRef<string[]>([]);
  const lastTracked = useRef<Tracked | null>(null);
  const logged = useRef(false);
  const profileRef = useRef(activeProfile);
  profileRef.current = activeProfile;
  const profileId = activeProfile?.id;
  const key = profileId ? presenceTopics([...communityIds].sort()).join('|') : '';

  const buildPayload = (profile: BroProfile) => ({
    user_id: profile.id,
    user_name: profile.name,
    ...(lastTracked.current?.extra ?? {}),
    status: lastTracked.current?.status ?? 'ONLINE',
    updated_at: new Date().toISOString(),
  });

  const open = (topic: string) => {
    if (!supabase || channels.current.has(topic) || !wanted.current.includes(topic)) return;
    const pending = closing.current.get(topic);
    if (pending) {
      void pending.then(() => open(topic));
      return;
    }
    const channel: any = supabase.channel(topic);
    channels.current.set(topic, channel);
    try {
      connect(topic, channel);
    } catch (err) {
      // Ex.: o canal anterior não conseguiu sair. Sem presença ali, mas o app segue.
      console.warn('Erro ao abrir canal de presença:', err);
      channels.current.delete(topic);
    }
  };

  const connect = (topic: string, channel: any) => {
    const isCurrent = () => channels.current.get(topic) === channel;
    channel
      .on('presence', { event: 'sync' }, () => {
        if (!isCurrent()) return;
        const list = Object.values(channel.presenceState()).flat();
        setByTopic((prev) => ({ ...prev, [topic]: list }));
      })
      .subscribe(async (status: string) => {
        if (!isCurrent()) return;
        if (status !== 'SUBSCRIBED') {
          joined.current.delete(topic);
          return;
        }
        joined.current.add(topic);
        const profile = profileRef.current;
        if (!profile) return;
        const payload = buildPayload(profile);
        try {
          await channel.track(payload);
        } catch (err) {
          console.warn('Erro ao publicar presença:', err);
        }
        if (logged.current) return;
        logged.current = true;
        await logPresence(payload);
      });
  };

  const close = (topic: string) => {
    const channel = channels.current.get(topic);
    if (!channel) return;
    channels.current.delete(topic);
    joined.current.delete(topic);
    setByTopic(({ [topic]: _removed, ...rest }) => rest);
    channel.untrack();
    const done = Promise.resolve(supabase?.removeChannel(channel))
      .catch(() => undefined)
      .then(() => {
        closing.current.delete(topic);
      });
    closing.current.set(topic, done);
  };

  // Saída (logout, troca de perfil ou desmontagem): fecha tudo e avisa OFFLINE uma vez.
  useEffect(() => {
    const profile = profileRef.current;
    if (!profileId || !profile) return;
    return () => {
      wanted.current = [];
      [...channels.current.keys()].forEach(close);
      lastTracked.current = null;
      logged.current = false;
      if (!isSupabaseConfigured) return;
      void logPresence({
        user_id: profile.id,
        user_name: profile.name,
        status: 'OFFLINE',
        updated_at: new Date().toISOString(),
      });
    };
  }, [profileId]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    wanted.current = key ? key.split('|') : [];
    [...channels.current.keys()].filter((topic) => !wanted.current.includes(topic)).forEach(close);
    wanted.current.forEach(open);
  }, [key, profileId]);

  const onlineBros = useMemo(
    () => collectOnlineBros(Object.values(byTopic).flat(), profileId, profiles),
    [byTopic, profileId, profiles]
  );

  const trackPresenceStatus = async (
    status: PartnerPresenceStatus,
    extra: Partial<BroPresenceState> = {}
  ): Promise<void> => {
    if (!activeProfile) return;
    lastTracked.current = { status, extra };
    if (channels.current.size === 0) return;
    const open = [...joined.current].map((topic) => channels.current.get(topic));
    const payload = buildPayload(activeProfile);
    const results = await Promise.allSettled(open.map((c) => c.track(payload)));
    results.forEach((r) => {
      if (r.status === 'rejected') console.warn('Erro ao atualizar status de presença:', r.reason);
    });
    if (isSupabaseConfigured) await logPresence(payload);
  };

  return { onlineBros, trackPresenceStatus };
};
