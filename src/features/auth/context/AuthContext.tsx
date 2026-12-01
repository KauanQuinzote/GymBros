import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { BroProfile } from '../../../shared/types';
import { LocalStorageService, DEFAULT_PROFILES } from '../../../shared/services/storage';
import { supabase, isSupabaseConfigured } from '../../../shared/services/supabaseClient';
import { persistProfileStats, ProfileStats } from '../services/persistProfileStats';
import {
  PendingStatField,
  clearPendingStats,
  getPendingStats,
  markPendingStats,
} from '../services/pendingProfileStats';
import { toLocalDateString } from '../../../shared/utils/localDate';
import { computeNextStreak } from '../domain/computeNextStreak';

export type PartnerPresenceStatus = 'ONLINE' | 'TRAINING' | 'OFFLINE';

export interface BroPresenceState {
  user_id: string;
  user_name: string;
  avatar_color?: string;
  initials?: string;
  status: PartnerPresenceStatus;
  routine_name?: string;
  current_exercise?: string;
  current_weight_kg?: number;
  current_set?: number;
  updated_at: string;
}

interface AuthContextType {
  activeProfile: BroProfile | null;
  partnerProfile: BroProfile | null;
  profiles: BroProfile[];
  isPartnerOnline: boolean;
  partnerStatus: PartnerPresenceStatus;
  onlineBros: BroPresenceState[];
  loginWithPin: (profileId: string, pin: string) => boolean;
  logout: () => void;
  addBroPoints: (amount: number) => Promise<void>;
  incrementStreak: () => Promise<void>;
  registerProfile: (data: Omit<BroProfile, 'id' | 'bro_points' | 'streak'>) => Promise<BroProfile>;
  loadProfiles: () => Promise<void>;
  trackPresenceStatus: (status: PartnerPresenceStatus, extra?: Partial<BroPresenceState>) => Promise<void>;
  /** Define a comunidade cujo canal de presenca deve ser usado (null = canal global legado). */
  setPresenceScope: (communityId: string | null) => void;
  isLoading: boolean;
}

const generateUUID = (): string => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

/** Canal de presenca isolado por comunidade (ADR 006). */
export const getPresenceChannelName = (communityId: string | null): string =>
  communityId ? `presence:community:${communityId}` : 'bro_presence';

const STAT_FIELDS: PendingStatField[] = ['bro_points', 'streak', 'last_workout_date'];

/**
 * Envia pontos/streak ao Supabase e registra o resultado (issue #42): campos que falharam ficam
 * pendentes para reenvio ao reabrir o app; campos gravados com sucesso deixam de estar pendentes.
 */
const syncProfileStats = async (profileId: string, stats: ProfileStats): Promise<void> => {
  const fields = STAT_FIELDS.filter((f) => f in stats);
  if (fields.length === 0) return;
  const ok = await persistProfileStats(profileId, stats);
  if (!ok) {
    await markPendingStats(profileId, fields);
    return;
  }
  // So deixa de estar pendente o campo cujo valor local ainda e o que foi gravado: se um treino
  // mais novo mudou o valor (e falhou) enquanto esta gravacao estava na rede, a pendencia continua.
  const local = (await LocalStorageService.getProfiles()).find((p) => p.id === profileId);
  const confirmed = local ? fields.filter((f) => local[f] === stats[f]) : fields;
  if (confirmed.length > 0) await clearPendingStats(profileId, confirmed);
};

/**
 * Perfis vindos do servidor recebem por cima os valores locais dos campos que nao chegaram ao
 * Supabase (sem isso o valor antigo do servidor apagaria os pontos ganhos offline). Devolve tambem
 * o que precisa ser reenviado.
 */
const applyPendingStats = async (
  serverProfiles: BroProfile[]
): Promise<{ merged: BroProfile[]; toResend: Array<{ id: string; stats: ProfileStats }> }> => {
  const pending = await getPendingStats();
  if (Object.keys(pending).length === 0) return { merged: serverProfiles, toResend: [] };

  const localProfiles = await LocalStorageService.getProfiles();
  const toResend: Array<{ id: string; stats: ProfileStats }> = [];
  const merged = serverProfiles.map((serverProfile) => {
    const fields = pending[serverProfile.id];
    const local = localProfiles.find((p) => p.id === serverProfile.id);
    if (!fields?.length || !local) return serverProfile;
    const stats: ProfileStats = {};
    fields.forEach((f) => {
      (stats as Record<string, unknown>)[f] = local[f];
    });
    toResend.push({ id: serverProfile.id, stats });
    return { ...serverProfile, ...stats };
  });
  return { merged, toResend };
};

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [profiles, setProfiles] = useState<BroProfile[]>([]);
  // Copia sempre atualizada de `profiles` para mutacoes encadeadas no mesmo render
  const profilesRef = useRef<BroProfile[]>([]);
  profilesRef.current = profiles;
  const [activeProfile, setActiveProfile] = useState<BroProfile | null>(null);
  const [isPartnerOnline, setIsPartnerOnline] = useState(false);
  const [partnerStatus, setPartnerStatus] = useState<PartnerPresenceStatus>('OFFLINE');
  const [onlineBros, setOnlineBros] = useState<BroPresenceState[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [presenceScope, setPresenceScope] = useState<string | null>(null);
  const presenceChannelRef = useRef<any>(null);
  // Ultimo status rastreado (ex.: TRAINING com exercicio atual), reaplicado ao trocar de canal de comunidade
  const lastTrackedRef = useRef<{ status: PartnerPresenceStatus; extra: Partial<BroPresenceState> } | null>(null);
  const presenceScopeRef = useRef<string | null>(null);
  presenceScopeRef.current = presenceScope;

  useEffect(() => {
    loadProfiles();
  }, []);

  const loadProfiles = async () => {
    setIsLoading(true);
    let loadedProfiles: BroProfile[] = [];

    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase.from('profiles').select('*');
        if (!error && data) {
          loadedProfiles = data.map((item: any) => ({
            id: String(item.id),
            name: item.name || 'Bro',
            initials:
              item.initials ||
              (item.name
                ? item.name
                    .split(' ')
                    .filter(Boolean)
                    .map((n: string) => n[0])
                    .slice(0, 2)
                    .join('')
                    .toUpperCase()
                : 'BR'),
            avatar_color: item.avatar_color || '#0A84FF',
            pin_code: String(item.pin_code || '1234'),
            email: item.email || undefined,
            bro_points: Number(item.bro_points) || 0,
            streak: Number(item.streak) || 0,
            last_workout_date: item.last_workout_date || undefined,
          }));
          // Antes de sobrescrever o cache: mantem e reenvia o que ficou offline (issue #42)
          const { merged, toResend } = await applyPendingStats(loadedProfiles);
          loadedProfiles = merged;
          await LocalStorageService.saveProfiles(loadedProfiles);
          // Sem await: abrir o app nao espera a rede
          toResend.forEach(({ id, stats }) => void syncProfileStats(id, stats));
        } else {
          loadedProfiles = await LocalStorageService.getProfiles();
        }
      } catch (err) {
        console.warn('Failed to load profiles from Supabase cloud, falling back to local storage:', err);
        loadedProfiles = await LocalStorageService.getProfiles();
      }
    } else {
      loadedProfiles = await LocalStorageService.getProfiles();
    }

    setProfiles(loadedProfiles);
    setIsLoading(false);
  };

  const partnerProfile = activeProfile
    ? profiles.find((p) => p.id !== activeProfile.id) || null
    : null;

  // Gerenciamento de Presença em Tempo Real via Supabase Presence (WebSockets)
  useEffect(() => {
    if (!activeProfile) {
      setIsPartnerOnline(false);
      setPartnerStatus('OFFLINE');
      return;
    }

    let presenceChannel: any = null;
    const subscribedScope = presenceScope;
    // Presencas do canal anterior nao pertencem a nova comunidade
    setOnlineBros([]);

    if (isSupabaseConfigured && supabase) {
      presenceChannel = supabase.channel(getPresenceChannelName(presenceScope));
      presenceChannelRef.current = presenceChannel;

      presenceChannel
        .on('presence', { event: 'sync' }, () => {
          const state = presenceChannel.presenceState();
          const collectedBros: BroPresenceState[] = [];

          Object.values(state).forEach((presences: any) => {
            presences.forEach((p: any) => {
              if (p.user_id !== activeProfile.id) {
                const profileMatch = profiles.find((prof) => prof.id === p.user_id);
                collectedBros.push({
                  user_id: p.user_id,
                  user_name: p.user_name || profileMatch?.name || 'Bro',
                  avatar_color: profileMatch?.avatar_color,
                  initials: profileMatch?.initials || (p.user_name ? p.user_name.slice(0, 2).toUpperCase() : 'BR'),
                  status: p.status || 'ONLINE',
                  routine_name: p.routine_name,
                  current_exercise: p.current_exercise,
                  current_weight_kg: p.current_weight_kg,
                  current_set: p.current_set,
                  updated_at: p.updated_at || new Date().toISOString(),
                });
              }
            });
          });

          setOnlineBros(collectedBros);

          if (partnerProfile) {
            const partnerPresence = collectedBros.find((b) => b.user_id === partnerProfile.id);
            if (partnerPresence) {
              setIsPartnerOnline(true);
              setPartnerStatus(partnerPresence.status);
            } else {
              setIsPartnerOnline(false);
              setPartnerStatus('OFFLINE');
            }
          }
        })
        .subscribe(async (status: string) => {
          if (status === 'SUBSCRIBED') {
            const last = lastTrackedRef.current;
            const trackPayload = {
              user_id: activeProfile.id,
              user_name: activeProfile.name,
              ...(last?.extra ?? {}),
              status: last?.status ?? 'ONLINE',
              updated_at: new Date().toISOString(),
            };

            await presenceChannel.track(trackPayload);

            // Log server-side via Edge Function
            try {
              if (supabase?.functions) {
                await supabase.functions.invoke('presence-logger', {
                  body: trackPayload,
                });
              }
            } catch (err) {
              console.warn('Presence logger invocation failed:', err);
            }
          }
        });
    }

    return () => {
      if (presenceChannel && supabase) {
        // Troca de comunidade nao e saida do app: nao registra OFFLINE nesse caso
        const isScopeSwitch = presenceScopeRef.current !== subscribedScope;
        if (activeProfile && supabase.functions && !isScopeSwitch) {
          supabase.functions.invoke('presence-logger', {
            body: {
              user_id: activeProfile.id,
              user_name: activeProfile.name,
              status: 'OFFLINE',
              updated_at: new Date().toISOString(),
            },
          }).catch((err) => console.warn('Offline presence logger invocation failed:', err));
        }
        presenceChannel.untrack();
        supabase.removeChannel(presenceChannel);
        presenceChannelRef.current = null;
      }
    };
  }, [activeProfile, partnerProfile, presenceScope]);

  const trackPresenceStatus = async (
    status: PartnerPresenceStatus,
    extra: Partial<BroPresenceState> = {}
  ) => {
    if (!activeProfile) return;
    lastTrackedRef.current = { status, extra };
    if (!presenceChannelRef.current) return;
    try {
      const payload = {
        user_id: activeProfile.id,
        user_name: activeProfile.name,
        status,
        ...extra,
        updated_at: new Date().toISOString(),
      };
      await presenceChannelRef.current.track(payload);

      if (isSupabaseConfigured && supabase?.functions) {
        await supabase.functions.invoke('presence-logger', {
          body: payload,
        });
      }
    } catch (e) {
      console.warn('Erro ao atualizar status de presença:', e);
    }
  };

  const loginWithPin = (profileId: string, pin: string): boolean => {
    const target = profiles.find((p) => p.id === profileId);
    if (target && target.pin_code === pin) {
      setActiveProfile(target);
      return true;
    }
    return false;
  };

  const logout = () => {
    setActiveProfile(null);
    lastTrackedRef.current = null;
    setIsPartnerOnline(false);
    setPartnerStatus('OFFLINE');
    setOnlineBros([]);
  };

  /**
   * Aplica `change` ao perfil ativo partindo da lista MAIS RECENTE (profilesRef), nao da closure do render.
   * Sem isso, chamadas em sequencia no mesmo render (finishWorkout: addBroPoints -> incrementStreak)
   * sobrescrevem a atualizacao anterior com dados antigos.
   */
  const updateActiveProfile = async (
    change: (current: BroProfile) => Partial<BroProfile> | null
  ): Promise<void> => {
    if (!activeProfile) return;
    const current = profilesRef.current.find((p) => p.id === activeProfile.id);
    if (!current) return;
    const patch = change(current);
    if (!patch) return;

    const updatedActive = { ...current, ...patch };
    const updatedProfiles = profilesRef.current.map((p) => (p.id === updatedActive.id ? updatedActive : p));
    profilesRef.current = updatedProfiles;
    setProfiles(updatedProfiles);
    setActiveProfile(updatedActive);
    await LocalStorageService.saveProfiles(updatedProfiles);
    // Sem await: finalizar o treino nao espera a rede (persistProfileStats nunca rejeita)
    void syncProfileStats(updatedActive.id, patch);
  };

  const addBroPoints = (amount: number) =>
    updateActiveProfile((current) => ({ bro_points: current.bro_points + amount }));

  const incrementStreak = () => {
    const today = toLocalDateString();
    return updateActiveProfile((current) => {
      const next = computeNextStreak(current.last_workout_date, today, current.streak);
      return next === null ? null : { streak: next, last_workout_date: today };
    });
  };

  const registerProfile = async (
    data: Omit<BroProfile, 'id' | 'bro_points' | 'streak'>
  ): Promise<BroProfile> => {
    const id = generateUUID();
    const created: BroProfile = {
      id,
      bro_points: 0,
      streak: 0,
      ...data,
    };
    // Parte da lista mais recente (profilesRef) para nao descartar pontos creditados no mesmo render
    const updated = [...profilesRef.current, created];
    profilesRef.current = updated;
    setProfiles(updated);
    await LocalStorageService.saveProfiles(updated);

    if (isSupabaseConfigured && supabase) {
      try {
        const { data: insertedData, error } = await supabase
          .from('profiles')
          .insert([
            {
              id: created.id,
              name: created.name,
              initials: created.initials,
              avatar_color: created.avatar_color,
              pin_code: created.pin_code,
              email: created.email,
              bro_points: 0,
              streak: 0,
            },
          ])
          .select()
          .single();

        if (!error && insertedData) {
          const synced: BroProfile = {
            id: String(insertedData.id),
            name: insertedData.name,
            initials: insertedData.initials || created.initials,
            avatar_color: insertedData.avatar_color || created.avatar_color,
            pin_code: String(insertedData.pin_code || created.pin_code),
            email: insertedData.email || created.email,
            bro_points: Number(insertedData.bro_points) || 0,
            streak: Number(insertedData.streak) || 0,
            last_workout_date: insertedData.last_workout_date || undefined,
          };
          const syncedProfiles = profilesRef.current.map((p) => (p.id === created.id ? synced : p));
          profilesRef.current = syncedProfiles;
          setProfiles(syncedProfiles);
          await LocalStorageService.saveProfiles(syncedProfiles);
          return synced;
        }
      } catch (err) {
        console.warn('Failed to sync profile to cloud:', err);
      }
    }
    return created;
  };

  return (
    <AuthContext.Provider
      value={{
        activeProfile,
        partnerProfile,
        profiles,
        isPartnerOnline,
        partnerStatus,
        onlineBros,
        loginWithPin,
        logout,
        addBroPoints,
        incrementStreak,
        registerProfile,
        loadProfiles,
        trackPresenceStatus,
        setPresenceScope,
        isLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

