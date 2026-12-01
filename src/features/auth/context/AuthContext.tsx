
import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';

import { BroProfile } from '../../../shared/types';
import { LocalStorageService } from '../../../shared/services/storage';
import {
  supabase,
  isSupabaseConfigured,
} from '../../../shared/services/supabaseClient';

import {
  persistProfileStats,
  ProfileStats,
} from '../services/persistProfileStats';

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
  incrementStreak: () => Promise<void>;

  loadProfiles: () => Promise<void>;

  trackPresenceStatus: (
    status: PartnerPresenceStatus,
    extra?: Partial<BroPresenceState>
  ) => Promise<void>;

  setPresenceScope: (communityId: string | null) => void;

  isLoading: boolean;
}

export const getPresenceChannelName = (
  communityId: string | null
): string =>
  communityId
    ? `presence:community:${communityId}`
    : 'bro_presence';

export const getPresenceChannelNamePublic = getPresenceChannelName;

const STAT_FIELDS: PendingStatField[] = [
  'bro_points',
  'streak',
  'last_workout_date',
];

const AuthContext = createContext<AuthContextType>(
  {} as AuthContextType
);

const allowedColors = [
  '#0A84FF',
  '#30D158',
  '#FF9F0A',
  '#BF5AF2',
  '#FF375F',
  '#64D2FF',
];

const mapProfile = (item: any): BroProfile => ({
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
 * Sincroniza pontos e streak com o Supabase.
 * Se houver falha, mantém os campos pendentes para nova tentativa.
 */
const syncProfileStats = async (
  profileId: string,
  stats: ProfileStats
): Promise<void> => {
  const fields = STAT_FIELDS.filter((field) => field in stats);

  if (fields.length === 0) return;

  const success = await persistProfileStats(profileId, stats);

  if (!success) {
    await markPendingStats(profileId, fields);
    return;
  }

  const localProfiles = await LocalStorageService.getProfiles();
  const localProfile = localProfiles.find(
    (profile) => profile.id === profileId
  );

  const confirmed = localProfile
    ? fields.filter(
        (field) =>
          (localProfile as any)[field] === (stats as any)[field]
      )
    : fields;

  if (confirmed.length > 0) {
    await clearPendingStats(profileId, confirmed);
  }
};

/**
 * Preserva os valores locais ainda não sincronizados.
 */
const applyPendingStats = async (
  serverProfiles: BroProfile[]
): Promise<{
  merged: BroProfile[];
  toResend: Array<{ id: string; stats: ProfileStats }>;
}> => {
  const pending = await getPendingStats();

  if (Object.keys(pending).length === 0) {
    return {
      merged: serverProfiles,
      toResend: [],
    };
  }

  const localProfiles = await LocalStorageService.getProfiles();

  const toResend: Array<{
    id: string;
    stats: ProfileStats;
  }> = [];

  const merged = serverProfiles.map((serverProfile) => {
    const fields = pending[serverProfile.id];

    const localProfile = localProfiles.find(
      (profile) => profile.id === serverProfile.id
    );

    if (!fields?.length || !localProfile) {
      return serverProfile;
    }

    const stats: ProfileStats = {};

    fields.forEach((field) => {
      (stats as Record<string, unknown>)[field] =
        (localProfile as any)[field];
    });

    toResend.push({
      id: serverProfile.id,
      stats,
    });

    return {
      ...serverProfile,
      ...stats,
    };
  });

  return {
    merged,
    toResend,
  };
};

export const AuthProvider: React.FC<{
  children: React.ReactNode;
}> = ({ children }) => {
  const [profiles, setProfiles] = useState<BroProfile[]>([]);
  const profilesRef = useRef<BroProfile[]>([]);

  profilesRef.current = profiles;

  const [activeProfile, setActiveProfile] =
    useState<BroProfile | null>(null);

  const [isPartnerOnline, setIsPartnerOnline] = useState(false);

  const [partnerStatus, setPartnerStatus] =
    useState<PartnerPresenceStatus>('OFFLINE');

  const [onlineBros, setOnlineBros] = useState<BroPresenceState[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [authUserId, setAuthUserId] = useState<string | null>(null);
  // Evita limpar o cache local antes de getSession() confirmar que não há sessão.
  const [hasResolvedSession, setHasResolvedSession] = useState(false);

  const [presenceScope, setPresenceScope] =
    useState<string | null>(null);

  const presenceChannelRef = useRef<any>(null);

  const lastTrackedRef = useRef<{
    status: PartnerPresenceStatus;
    extra: Partial<BroPresenceState>;
  } | null>(null);

  const presenceScopeRef = useRef<string | null>(null);
  presenceScopeRef.current = presenceScope;

  /**
   * Recupera e acompanha a sessão do Supabase Auth.
   */
  useEffect(() => {
    if (!supabase) {
      setHasResolvedSession(true);
      setIsLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        console.warn(
          'Erro ao recuperar sessão:',
          error.message
        );

        if (mounted) {
          setHasResolvedSession(true);
          setIsLoading(false);
        }

        return;
      }

      if (mounted) {
        setAuthUserId(data.session?.user.id ?? null);
        setHasResolvedSession(true);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) {
        setAuthUserId(session?.user.id ?? null);
        setHasResolvedSession(true);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  /**
   * Carrega somente o perfil associado à sessão autenticada.
   */
  const loadProfiles = async (
    userId: string | null = authUserId
  ): Promise<void> => {
    if (!userId || !supabase || !isSupabaseConfigured) {
      profilesRef.current = [];
      setProfiles([]);
      setActiveProfile(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('auth_user_id', userId);

      if (error) {
        throw error;
      }

      let loadedProfiles: BroProfile[] = (data ?? []).map(mapProfile);

      const { merged, toResend } =
        await applyPendingStats(loadedProfiles);

      loadedProfiles = merged;

      profilesRef.current = loadedProfiles;
      setProfiles(loadedProfiles);

      const ownProfile =
        loadedProfiles.find(
          (profile) =>
            data?.some(
              (item: any) =>
                String(item.id) === profile.id &&
                item.auth_user_id === userId
            )
        ) ?? null;

      setActiveProfile(ownProfile);

      await LocalStorageService.saveProfiles(loadedProfiles);

      // Reenvia estatísticas pendentes sem bloquear a abertura do aplicativo.
      toResend.forEach(({ id, stats }) => {
        void syncProfileStats(id, stats);
      });
    } catch (err) {
      console.error(
        'Erro ao carregar perfil autorizado do Supabase:',
        err
      );

      profilesRef.current = [];
      setProfiles([]);
      setActiveProfile(null);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Atualiza os dados quando a sessão muda.
   */
  useEffect(() => {
    // A sessão inicial ainda está sendo recuperada: não apagar dados locais neste intervalo.
    if (!hasResolvedSession) {
      return;
    }

    if (authUserId) {
      void loadProfiles(authUserId);
    } else {
      profilesRef.current = [];
      setProfiles([]);
      setActiveProfile(null);
      setOnlineBros([]);
      setIsPartnerOnline(false);
      setPartnerStatus('OFFLINE');
      setIsLoading(false);

      void LocalStorageService.saveProfiles([]);
    }
  }, [authUserId, hasResolvedSession]);

  const partnerProfile = activeProfile
    ? profiles.find(
        (profile) => profile.id !== activeProfile.id
      ) || null
    : null;

  /**
   * Presença em tempo real isolada por comunidade.
   */
  useEffect(() => {
    if (!activeProfile) {
      setIsPartnerOnline(false);
      setPartnerStatus('OFFLINE');
      setOnlineBros([]);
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
            presences.forEach((presence: any) => {
              if (presence.user_id !== activeProfile.id) {
                const profileMatch = profiles.find(
                  (profile) => profile.id === presence.user_id
                );

                collectedBros.push({
                  user_id: presence.user_id,
                  user_name:
                    presence.user_name ||
                    profileMatch?.name ||
                    'Bro',
                  avatar_color: profileMatch?.avatar_color,
                  initials:
                    profileMatch?.initials ||
                    (presence.user_name
                      ? presence.user_name.slice(0, 2).toUpperCase()
                      : 'BR'),
                  status: presence.status || 'ONLINE',
                  routine_name: presence.routine_name,
                  current_exercise: presence.current_exercise,
                  current_weight_kg: presence.current_weight_kg,
                  current_set: presence.current_set,
                  updated_at:
                    presence.updated_at || new Date().toISOString(),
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
        // Trocar de comunidade não significa sair do aplicativo.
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

  /**
   * Atualiza o status de presença.
   */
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

  /**
   * Login com e-mail e senha.
   */
  const signInWithEmail = async (
    email: string,
    password: string
  ): Promise<void> => {
    if (!supabase) {
      throw new Error('Supabase não está configurado.');
    }

    const normalizedEmail = email.trim().toLowerCase();

    const { data, error } =
      await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });

    if (error) {
      throw error;
    }

    if (!data.user?.email_confirmed_at) {
      await supabase.auth.signOut();
      throw new Error('EMAIL_NOT_VERIFIED');
    }

    // Vincula o perfil antigo à identidade autenticada.
    const { error: linkError } = await supabase.rpc(
      'link_profile_to_authenticated_user'
    );

    if (linkError) {
      await supabase.auth.signOut();
      throw linkError;
    }

    const { data: profile, error: profileError } =
      await supabase
        .from('profiles')
        .select('*')
        .eq('auth_user_id', data.user.id)
        .single();

    if (profileError || !profile) {
      await supabase.auth.signOut();
      throw new Error('PROFILE_NOT_FOUND');
    }

    const mappedProfile = mapProfile(profile);

    const updatedProfiles = profilesRef.current.some(
      (item) => item.id === mappedProfile.id
    )
      ? profilesRef.current.map((item) =>
          item.id === mappedProfile.id ? mappedProfile : item
        )
      : [...profilesRef.current, mappedProfile];

    profilesRef.current = updatedProfiles;

    setProfiles(updatedProfiles);
    setActiveProfile(mappedProfile);

    await LocalStorageService.saveProfiles(updatedProfiles);
  };

  /**
   * Cadastro com e-mail e senha.
   * O trigger do banco cria o perfil automaticamente.
   */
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

    if (!allowedColors.includes(data.avatar_color)) {
      throw new Error(
        'Selecione uma cor válida para seu perfil.'
      );
    }

    const { error } = await supabase.auth.signUp({
      email: data.email.trim().toLowerCase(),
      password: data.password,
      options: {
        data: {
          name: data.name.trim(),
          initials: data.initials,
          avatar_color: data.avatar_color,
        },
      },
    });

    if (error) {
      throw error;
    }
  };

  /**
   * Encerra a sessão autenticada.
   */
  const signOutAccount = async (): Promise<void> => {
    if (!supabase) {
      throw new Error('Supabase não está configurado.');
    }

    const { error } = await supabase.auth.signOut();

    if (error) {
      throw error;
    }

    setActiveProfile(null);
    profilesRef.current = [];
    setProfiles([]);
    setAuthUserId(null);

    lastTrackedRef.current = null;

    setOnlineBros([]);
    setIsPartnerOnline(false);
    setPartnerStatus('OFFLINE');

    await LocalStorageService.saveProfiles([]);
  };

  const logout = () => {
    lastTrackedRef.current = null;
    void signOutAccount();
  };

  /**
   * Atualiza o perfil usando sempre a versão mais recente.
   * Evita perder pontos em operações encadeadas.
   */
  const updateActiveProfile = async (
    change: (
      current: BroProfile
    ) => Partial<BroProfile> | null
  ): Promise<void> => {
    if (!activeProfile) return;

    const current = profilesRef.current.find(
      (profile) => profile.id === activeProfile.id
    );

    if (!current) return;

    const patch = change(current);

    if (!patch) return;

    const updatedActive = {
      ...current,
      ...patch,
    };

    const updatedProfiles = profilesRef.current.map(
      (profile) =>
        profile.id === updatedActive.id
          ? updatedActive
          : profile
    );

    profilesRef.current = updatedProfiles;

    setProfiles(updatedProfiles);
    setActiveProfile(updatedActive);

    await LocalStorageService.saveProfiles(updatedProfiles);

    // A sincronização não bloqueia a finalização do treino.
    void syncProfileStats(updatedActive.id, patch);
  };

  /**
   * Adiciona pontos.
   */
  const addBroPoints = (amount: number): Promise<void> =>
    updateActiveProfile((current) => ({
      bro_points: current.bro_points + amount,
    }));

  /**
   * Atualiza a sequência de treinos.
   */
  const incrementStreak = (): Promise<void> => {
    const today = toLocalDateString();

    return updateActiveProfile((current) => {
      const next = computeNextStreak(
        current.last_workout_date,
        today,
        current.streak
      );

      if (next === null) {
        return null;
      }

      return {
        streak: next,
        last_workout_date: today,
      };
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
