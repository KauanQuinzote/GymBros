
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Platform } from 'react-native';

import { BroProfile } from '../../../shared/types';
import { LocalStorageService } from '../../../shared/services/storage';
import {
  supabase,
  isSupabaseConfigured,
} from '../../../shared/services/supabaseClient';
import { persistProfileStats, ProfileStats } from '../services/persistProfileStats';
import {
  PendingStatField,
  clearPendingStats,
  getPendingStats,
  markPendingStats,
} from '../services/pendingProfileStats';
import { toLocalDateString } from '../../../shared/utils/localDate';
import { classifySignup } from '../services/accountRecovery';
import { computeNextStreak } from '../domain/computeNextStreak';
import { mergeRefreshedProfiles, toBroProfile } from '../domain/mergeRefreshedProfiles';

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
  authUserId: string | null;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (data: {
    name: string;
    email: string;
    password: string;
    initials: string;
    avatar_color: string;
  }) => Promise<void>;
  signOutAccount: () => Promise<void>;

  activeProfile: BroProfile | null;
  partnerProfile: BroProfile | null;
  profiles: BroProfile[];

  isPartnerOnline: boolean;
  partnerStatus: PartnerPresenceStatus;
  onlineBros: BroPresenceState[];

  logout: () => void;
  addBroPoints: (amount: number) => Promise<void>;
  /** Conta o treino no dia local de `workoutDate` (padrão: agora). */
  incrementStreak: (workoutDate?: Date) => Promise<void>;

  loadProfiles: () => Promise<void>;
  /** Atualiza a lista de bros sem mexer na sessão: usado quando os membros da comunidade mudam. */
  refreshProfiles: () => Promise<void>;

  trackPresenceStatus: (
    status: PartnerPresenceStatus,
    extra?: Partial<BroPresenceState>
  ) => Promise<void>;

  setPresenceScope: (communityId: string | null) => void;

  isLoading: boolean;
}

const getPresenceChannelName = (
  communityId: string | null
): string =>
  communityId
    ? `presence:community:${communityId}`
    : 'bro_presence';

export const getPresenceChannelNamePublic = getPresenceChannelName;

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

export const AuthProvider: React.FC<{
  children: React.ReactNode;
}> = ({ children }) => {
  const [profiles, setProfiles] = useState<BroProfile[]>([]);
  // Copia sempre atualizada de `profiles` para mutacoes encadeadas no mesmo render
  const profilesRef = useRef<BroProfile[]>([]);
  profilesRef.current = profiles;
  const [activeProfile, setActiveProfile] = useState<BroProfile | null>(null);
  const [isPartnerOnline, setIsPartnerOnline] = useState(false);
  const [partnerStatus, setPartnerStatus] =
    useState<PartnerPresenceStatus>('OFFLINE');

  const [onlineBros, setOnlineBros] = useState<BroPresenceState[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const authUserIdRef = useRef<string | null>(null);
  authUserIdRef.current = authUserId;

  const [presenceScope, setPresenceScope] =
    useState<string | null>(null);

  const presenceChannelRef = useRef<any>(null);

  const lastTrackedRef = useRef<{
    status: PartnerPresenceStatus;
    extra: Partial<BroPresenceState>;
  } | null>(null);

  const presenceScopeRef = useRef<string | null>(null);
  presenceScopeRef.current = presenceScope;

  // Recupera e acompanha a sessão do Supabase Auth.
  useEffect(() => {
    if (!supabase?.auth) {
      setIsLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        console.warn('Erro ao recuperar sessão:', error.message);
        if (mounted) setIsLoading(false);
        return;
      }

      if (mounted) {
        setAuthUserId(data.session?.user.id ?? null);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) {
        setAuthUserId(session?.user.id ?? null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Carrega somente os perfis permitidos pelas políticas RLS.
  const loadProfiles = async (
    userId: string | null = authUserId
  ): Promise<void> => {
    if (!userId || !supabase || !isSupabaseConfigured) {
      setProfiles([]);
      setActiveProfile(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*');

      if (error) throw error;

      const loadedProfiles: BroProfile[] = (data ?? []).map(toBroProfile);

      // Antes de sobrescrever o cache: mantem e reenvia o que ficou offline (issue #42)
      const { merged, toResend } = await applyPendingStats(loadedProfiles);
      profilesRef.current = merged;
      setProfiles(merged);

      const ownProfile = (data ?? []).find(
        (item: any) => item.auth_user_id === userId
      );

      const mappedOwnProfile = ownProfile
        ? merged.find(
            (profile) =>
              profile.id === String(ownProfile.id)
          ) ?? null
        : null;

      setActiveProfile(mappedOwnProfile);

      await LocalStorageService.saveProfiles(merged);
      // Sem await: abrir o app nao espera a rede
      toResend.forEach(({ id, stats }) => void syncProfileStats(id, stats));
    } catch (err) {
      console.error(
        'Erro ao carregar perfis autorizados do Supabase:',
        err
      );

      setProfiles([]);
      setActiveProfile(null);
    } finally {
      setIsLoading(false);
    }
  };

  // Diferente de loadProfiles: uma falha aqui mantém a lista atual e não derruba o login.
  const refreshProfiles = useCallback(async (): Promise<void> => {
    if (!authUserId || !supabase || !isSupabaseConfigured) return;
    try {
      const { data, error } = await supabase.from('profiles').select('*');
      if (error) throw error;
      if (authUserIdRef.current !== authUserId) return;
      const rows: any[] = data ?? [];
      const ownId = rows.find((item) => item.auth_user_id === authUserId)?.id;
      if (!ownId) return;
      const merged = mergeRefreshedProfiles(profilesRef.current, rows.map(toBroProfile), String(ownId));
      profilesRef.current = merged;
      setProfiles(merged);
      await LocalStorageService.saveProfiles(merged);
    } catch (err) {
      console.warn('Erro ao atualizar os perfis dos bros:', err);
    }
  }, [authUserId]);

  // Atualiza os dados quando a sessão muda.
  useEffect(() => {
    if (authUserId) {
      void loadProfiles(authUserId);
    } else {
      setProfiles([]);
      setActiveProfile(null);
      setOnlineBros([]);
      setIsPartnerOnline(false);
      setPartnerStatus('OFFLINE');
      setIsLoading(false);
    }
  }, [authUserId]);

  const partnerProfile = activeProfile
    ? profiles.find(
        (profile) => profile.id !== activeProfile.id
      ) || null
    : null;

  // Presença em tempo real.
  useEffect(() => {
    if (!activeProfile) {
      setIsPartnerOnline(false);
      setPartnerStatus('OFFLINE');
      return;
    }

    let presenceChannel: any = null;

    const subscribedScope = presenceScope;

    setOnlineBros([]);

    if (isSupabaseConfigured && supabase) {
      presenceChannel = supabase.channel(
        getPresenceChannelName(presenceScope)
      );

      presenceChannelRef.current = presenceChannel;

      presenceChannel
        .on('presence', { event: 'sync' }, () => {
          const state = presenceChannel.presenceState();

          const collectedBros: BroPresenceState[] = [];

          Object.values(state).forEach((presences: any) => {
            presences.forEach((p: any) => {
              if (p.user_id !== activeProfile.id) {
                const profileMatch = profiles.find(
                  (profile) => profile.id === p.user_id
                );

                collectedBros.push({
                  user_id: p.user_id,
                  user_name:
                    p.user_name ||
                    profileMatch?.name ||
                    'Bro',
                  avatar_color: profileMatch?.avatar_color,
                  initials:
                    profileMatch?.initials ||
                    (p.user_name
                      ? p.user_name.slice(0, 2).toUpperCase()
                      : 'BR'),
                  status: p.status || 'ONLINE',
                  routine_name: p.routine_name,
                  current_exercise: p.current_exercise,
                  current_weight_kg: p.current_weight_kg,
                  current_set: p.current_set,
                  updated_at:
                    p.updated_at || new Date().toISOString(),
                });
              }
            });
          });

          setOnlineBros(collectedBros);

          if (partnerProfile) {
            const partnerPresence = collectedBros.find(
              (bro) => bro.user_id === partnerProfile.id
            );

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

            try {
              if (supabase?.functions) {
                await supabase.functions.invoke(
                  'presence-logger',
                  { body: trackPayload }
                );
              }
            } catch (err) {
              console.warn(
                'Presence logger invocation failed:',
                err
              );
            }
          }
        });
    }

    return () => {
      if (presenceChannel && supabase) {
        const isScopeSwitch =
          presenceScopeRef.current !== subscribedScope;

        if (
          activeProfile &&
          supabase.functions &&
          !isScopeSwitch
        ) {
          supabase.functions
            .invoke('presence-logger', {
              body: {
                user_id: activeProfile.id,
                user_name: activeProfile.name,
                status: 'OFFLINE',
                updated_at: new Date().toISOString(),
              },
            })
            .catch((err) =>
              console.warn(
                'Offline presence logger invocation failed:',
                err
              )
            );
        }

        presenceChannel.untrack();
        supabase.removeChannel(presenceChannel);
        presenceChannelRef.current = null;
      }
    };
  }, [activeProfile, partnerProfile, presenceScope]);

  // Atualiza o status de presença.
  const trackPresenceStatus = async (
    status: PartnerPresenceStatus,
    extra: Partial<BroPresenceState> = {}
  ): Promise<void> => {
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
    } catch (err) {
      console.warn(
        'Erro ao atualizar status de presença:',
        err
      );
    }
  };

  // Login com e-mail e senha.

const signInWithEmail = async (
  email: string,
  password: string
): Promise<void> => {
  if (!supabase) {
    throw new Error('Supabase não está configurado.');
  }

  const normalizedEmail = email.trim().toLowerCase();

  const { data, error } = await supabase.auth.signInWithPassword({
    email: normalizedEmail,
    password,
  });

  if (error) throw error;

  if (!data.user?.email_confirmed_at) {
    await supabase.auth.signOut();
    throw new Error('EMAIL_NOT_VERIFIED');
  }

  // Vincula automaticamente perfis antigos ainda não associados.
  const { error: linkError } = await supabase.rpc(
    'link_profile_to_authenticated_user'
  );

  if (linkError) {
    await supabase.auth.signOut();
    throw linkError;
  }

  // Busca o perfil já vinculado à conta autenticada.
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('*')
    .eq('auth_user_id', data.user.id)
    .single();

  if (profileError || !profile) {
    await supabase.auth.signOut();
    throw new Error('PROFILE_NOT_FOUND');
  }

  const serverProfile: BroProfile = {
    id: String(profile.id),
    name: profile.name,
    initials: profile.initials || 'BR',
    avatar_color: profile.avatar_color || '#0A84FF',
    email: profile.email || data.user.email,
    bro_points: Number(profile.bro_points) || 0,
    streak: Number(profile.streak) || 0,
    last_workout_date: profile.last_workout_date || undefined,
  };
  // O que ficou offline vale mais que o servidor (issue #42); o reenvio acontece em loadProfiles.
  const { merged } = await applyPendingStats([serverProfile]);
  const mappedProfile = merged[0];

  setProfiles((previous) => {
    const updated = previous.some((p) => p.id === mappedProfile.id)
      ? previous.map((p) =>
          p.id === mappedProfile.id ? mappedProfile : p
        )
      : [...previous, mappedProfile];

    void LocalStorageService.saveProfiles(updated);

    return updated;
  });

  setActiveProfile(mappedProfile);
};

  // Cadastro de conta e perfil.
  const signUpWithEmail = async (data: {
    name: string;
    email: string;
    password: string;
    initials: string;
    avatar_color: string;
  }): Promise<void> => {
    if (!supabase) {
      throw new Error('Supabase não está configurado.');
    }

    if (!data.name.trim()) {
      throw new Error('Informe seu nome.');
    }

    if (!data.email.trim() || !data.email.includes('@')) {
      throw new Error('Informe um e-mail válido.');
    }

    if (data.password.length < 6) {
      throw new Error(
        'A senha deve ter pelo menos 6 caracteres.'
      );
    }

    const allowedColors = [
      '#0A84FF',
      '#30D158',
      '#FF9F0A',
      '#BF5AF2',
      '#FF375F',
      '#64D2FF',
    ];

    if (!allowedColors.includes(data.avatar_color)) {
      throw new Error(
        'Selecione uma cor válida para seu perfil.'
      );
    }

    const emailRedirectTo =
      Platform.OS !== 'web' ? 'gymbros://' : undefined;

    const { data: signup, error } = await supabase.auth.signUp({
      email: data.email.trim().toLowerCase(),
      password: data.password,
      options: {
        ...(emailRedirectTo ? { emailRedirectTo } : {}),
        data: {
          name: data.name.trim(),
          initials: data.initials,
          avatar_color: data.avatar_color,
        },
      },
    });

    if (classifySignup(signup?.user ?? null, error) === 'existing') {
      throw new Error('ACCOUNT_ALREADY_EXISTS');
    }
    if (error) throw error;
  };

  // Encerrar sessão.
  const signOutAccount = async (): Promise<void> => {
    if (!supabase) {
      throw new Error('Supabase não está configurado.');
    }

    const { error } = await supabase.auth.signOut();

    if (error) throw error;

    setActiveProfile(null);
    setProfiles([]);
    setAuthUserId(null);

    lastTrackedRef.current = null;

    setOnlineBros([]);
    setIsPartnerOnline(false);
    setPartnerStatus('OFFLINE');

    // Perfis com pontos/streak ainda não enviados ficam no cache: os valores só existem aqui.
    const pending = await getPendingStats();
    const cached = await LocalStorageService.getProfiles();
    await LocalStorageService.saveProfiles(cached.filter((p) => pending[p.id]?.length));
  };

  const logout = () => {
    lastTrackedRef.current = null;
    void signOutAccount();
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

  const incrementStreak = (workoutDate: Date = new Date()) => {
    const today = toLocalDateString(workoutDate);
    return updateActiveProfile((current) => {
      const next = computeNextStreak(current.last_workout_date, today, current.streak);
      return next === null ? null : { streak: next, last_workout_date: today };
    });
  };

  return (
    <AuthContext.Provider
      value={{
        authUserId,
        signInWithEmail,
        signUpWithEmail,
        signOutAccount,
        activeProfile,
        partnerProfile,
        profiles,
        isPartnerOnline,
        partnerStatus,
        onlineBros,
        logout,
        addBroPoints,
        incrementStreak,
        loadProfiles,
        refreshProfiles,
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
