import { BroProfile } from '../../../shared/types';

/** Converte a linha de `profiles` do Supabase para o perfil usado no app. */
export const toBroProfile = (item: any): BroProfile => ({
  id: String(item.id),
  name: item.name || 'Bro',
  initials:
    item.initials ||
    (item.name
      ? item.name
          .split(' ')
          .filter(Boolean)
          .map((part: string) => part[0])
          .slice(0, 2)
          .join('')
          .toUpperCase()
      : 'BR'),
  avatar_color: item.avatar_color || '#0A84FF',
  email: item.email || undefined,
  bro_points: Number(item.bro_points) || 0,
  streak: Number(item.streak) || 0,
  last_workout_date: item.last_workout_date || undefined,
});

/**
 * Lista do servidor, mantendo o próprio perfil local (pode ter pontos ainda não enviados) e a mesma
 * referência dos perfis que não mudaram (a presença reconecta quando a referência do parceiro muda).
 */
export const mergeRefreshedProfiles = (
  current: BroProfile[],
  server: BroProfile[],
  ownId: string
): BroProfile[] => {
  const merged = server.map((profile) => {
    const local = current.find((p) => p.id === profile.id);
    if (!local) return profile;
    return local.id === ownId || JSON.stringify(local) === JSON.stringify(profile) ? local : profile;
  });
  const own = current.find((p) => p.id === ownId);
  return own && !merged.some((p) => p.id === ownId) ? [own, ...merged] : merged;
};
