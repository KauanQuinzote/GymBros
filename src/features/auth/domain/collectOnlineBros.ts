import { BroProfile } from '../../../shared/types';
import type { BroPresenceState } from '../context/AuthContext';

/** Canal de presença de cada comunidade; sem comunidade, o canal geral. */
export const presenceTopics = (communityIds: string[]): string[] =>
  communityIds.length === 0 ? ['bro_presence'] : communityIds.map((id) => `presence:community:${id}`);

const isNewer = (a: BroPresenceState, b: BroPresenceState) =>
  a.status !== b.status ? a.status === 'TRAINING' : a.updated_at > b.updated_at;

/**
 * Junta as presenças de todos os canais, uma por bro: quem está em duas comunidades (ou com duas abas)
 * aparece em mais de um lugar. Treinando vale mais que online; no empate, a mais recente.
 */
export const collectOnlineBros = (
  presences: any[],
  ownId: string | undefined,
  profiles: BroProfile[]
): BroPresenceState[] => {
  const byId = new Map<string, BroPresenceState>();
  presences.forEach((p) => {
    if (!p.user_id || p.user_id === ownId) return;
    const profile = profiles.find((item) => item.id === p.user_id);
    const bro: BroPresenceState = {
      user_id: p.user_id,
      user_name: p.user_name || profile?.name || 'Bro',
      avatar_color: profile?.avatar_color,
      initials: profile?.initials || (p.user_name ? p.user_name.slice(0, 2).toUpperCase() : 'BR'),
      status: p.status || 'ONLINE',
      routine_name: p.routine_name,
      current_exercise: p.current_exercise,
      current_weight_kg: p.current_weight_kg,
      current_set: p.current_set,
      updated_at: p.updated_at || '',
    };
    const current = byId.get(bro.user_id);
    if (!current || isNewer(bro, current)) byId.set(bro.user_id, bro);
  });
  return [...byId.values()];
};
