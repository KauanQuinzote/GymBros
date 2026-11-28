import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { BroProfile } from '../../../shared/types';
import { LocalStorageService, DEFAULT_PROFILES } from '../../../shared/services/storage';
import { supabase, isSupabaseConfigured } from '../../../shared/services/supabaseClient';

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
  signUpWithEmail: (email: string, password: string) => Promise<void>;
  signOutAccount: () => Promise<void>;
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

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [profiles, setProfiles] = useState<BroProfile[]>([]);
  const [activeProfile, setActiveProfile] = useState<BroProfile | null>(null);
  const [isPartnerOnline, setIsPartnerOnline] = useState(false);
  const [partnerStatus, setPartnerStatus] = useState<PartnerPresenceStatus>('OFFLINE');
  const [onlineBros, setOnlineBros] = useState<BroPresenceState[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const [presenceScope, setPresenceScope] = useState<string | null>(null);
  const presenceChannelRef = useRef<any>(null);

  // Preserva o último status ao trocar de comunidade.
  const lastTrackedRef = useRef<{
    status: PartnerPresenceStatus;
    extra: Partial<BroPresenceState>;
  } | null>(null);

  const presenceScopeRef = useRef<string | null>(null);
  presenceScopeRef.current = presenceScope;

  // Recupera e acompanha a sessão do Supabase Auth.
  useEffect(() => {
    if (!supabase) return;

    let mounted = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        console.warn('Erro ao recuperar sessão:', error.message);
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
          await LocalStorageService.saveProfiles(loadedProfiles);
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

  const signInWithEmail = async (
  email: string,
  password: string
): Promise<void> => {
  if (!supabase) {
    throw new Error('Supabase não está configurado.');
  }

  const { error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) {
    throw error;
  }
};

const signUpWithEmail = async (
  email: string,
  password: string
): Promise<void> => {
  if (!supabase) {
    throw new Error('Supabase não está configurado.');
  }

  const { error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
  });

  if (error) {
    throw error;
  }
};

const signOutAccount = async (): Promise<void> => {
  if (!supabase) {
    throw new Error('Supabase não está configurado.');
  }

  const { error } = await supabase.auth.signOut();

  if (error) {
    throw error;
  }

  setActiveProfile(null);
  setOnlineBros([]);
  setIsPartnerOnline(false);
  setPartnerStatus('OFFLINE');
};

  const logout = () => {
    setActiveProfile(null);
    lastTrackedRef.current = null;
    setIsPartnerOnline(false);
    setPartnerStatus('OFFLINE');
    setOnlineBros([]);
  };

  const addBroPoints = async (amount: number) => {
    if (!activeProfile) return;
    const updatedProfiles = profiles.map((p) => {
      if (p.id === activeProfile.id) {
        return { ...p, bro_points: p.bro_points + amount };
      }
      return p;
    });
    setProfiles(updatedProfiles);
    const currentActive = updatedProfiles.find((p) => p.id === activeProfile.id);
    if (currentActive) setActiveProfile(currentActive);
    await LocalStorageService.saveProfiles(updatedProfiles);
  };

  const incrementStreak = async () => {
    if (!activeProfile) return;
    const today = new Date().toISOString().split('T')[0];
    if (activeProfile.last_workout_date === today) return;

    const updatedProfiles = profiles.map((p) => {
      if (p.id === activeProfile.id) {
        return {
          ...p,
          streak: p.streak + 1,
          last_workout_date: today,
        };
      }
      return p;
    });
    setProfiles(updatedProfiles);
    const currentActive = updatedProfiles.find((p) => p.id === activeProfile.id);
    if (currentActive) setActiveProfile(currentActive);
    await LocalStorageService.saveProfiles(updatedProfiles);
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
    const updated = [...profiles, created];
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
          const syncedProfiles = updated.map((p) => (p.id === created.id ? synced : p));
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

