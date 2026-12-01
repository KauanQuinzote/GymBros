import AsyncStorage from '@react-native-async-storage/async-storage';
import { BroProfile, CardioLogEntry, WorkoutRoutine, WorkoutSession, WorkoutSetLog } from '../types';

const PROFILES_KEY = '@mybroth_profiles';
const SESSIONS_KEY = '@mybroth_sessions';
const SETS_KEY = '@mybroth_sets';
const ROUTINES_KEY = '@mybroth_routines';
const REST_TIMER_SETTINGS_KEY = '@gymbros_rest_timer_settings';
const CARDIO_KEY = '@gymbros_cardio';

export interface RestTimerSettings {
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  defaultRestDuration: number;
}

export const DEFAULT_REST_TIMER_SETTINGS: RestTimerSettings = {
  soundEnabled: true,
  hapticsEnabled: true,
  defaultRestDuration: 60,
};

export const DEFAULT_PROFILES: BroProfile[] = [];

export const DEFAULT_ROUTINES: WorkoutRoutine[] = [];

export const LocalStorageService = {
  async getRestTimerSettings(): Promise<RestTimerSettings> {
    try {
      const data = await AsyncStorage.getItem(REST_TIMER_SETTINGS_KEY);
      if (!data) return DEFAULT_REST_TIMER_SETTINGS;

      const parsed = JSON.parse(data) as Partial<RestTimerSettings>;
      return {
        soundEnabled: parsed.soundEnabled ?? DEFAULT_REST_TIMER_SETTINGS.soundEnabled,
        hapticsEnabled: parsed.hapticsEnabled ?? DEFAULT_REST_TIMER_SETTINGS.hapticsEnabled,
        defaultRestDuration:
          parsed.defaultRestDuration ?? DEFAULT_REST_TIMER_SETTINGS.defaultRestDuration,
      };
    } catch {
      return DEFAULT_REST_TIMER_SETTINGS;
    }
  },

  async saveRestTimerSettings(settings: RestTimerSettings): Promise<void> {
    await AsyncStorage.setItem(REST_TIMER_SETTINGS_KEY, JSON.stringify(settings));
  },

  async getProfiles(): Promise<BroProfile[]> {
    try {
      const data = await AsyncStorage.getItem(PROFILES_KEY);
      if (!data) {
        return [];
      }
      const parsed: BroProfile[] = JSON.parse(data);
      const cleaned = parsed.filter(
        (p) =>
          !p.name.toLowerCase().includes('alpha') &&
          !p.name.toLowerCase().includes('beta') &&
          !p.id.toLowerCase().includes('alpha') &&
          !p.id.toLowerCase().includes('beta')
      );
      return cleaned;
    } catch {
      return [];
    }
  },

  async saveProfiles(profiles: BroProfile[]): Promise<void> {
    await AsyncStorage.setItem(PROFILES_KEY, JSON.stringify(profiles));
  },

  async getRoutines(profileId?: string): Promise<WorkoutRoutine[]> {
    try {
      const data = await AsyncStorage.getItem(ROUTINES_KEY);
      if (!data) {
        await AsyncStorage.setItem(ROUTINES_KEY, JSON.stringify(DEFAULT_ROUTINES));
        return [...DEFAULT_ROUTINES];
      }
      const allRoutines: WorkoutRoutine[] = JSON.parse(data);
      // Remove todas as rotinas legadas sem o campo created_by
      const validRoutines = allRoutines.filter((r) => Boolean(r.created_by));
      if (validRoutines.length !== allRoutines.length) {
        await AsyncStorage.setItem(ROUTINES_KEY, JSON.stringify(validRoutines));
      }
      if (profileId) {
        return validRoutines.filter((r) => r.created_by === profileId);
      }
      return validRoutines;
    } catch {
      return [...DEFAULT_ROUTINES];
    }
  },

  async saveRoutines(routines: WorkoutRoutine[]): Promise<void> {
    await AsyncStorage.setItem(ROUTINES_KEY, JSON.stringify(routines));
  },

  async addRoutine(routine: WorkoutRoutine): Promise<void> {
    const routines = await this.getRoutines();
    await this.saveRoutines([...routines, routine]);
  },

  async updateRoutine(routine: WorkoutRoutine): Promise<void> {
    const routines = await this.getRoutines();
    const idx = routines.findIndex((r) => r.id === routine.id);
    if (idx >= 0) {
      routines[idx] = routine;
      await this.saveRoutines(routines);
    }
  },

  async deleteRoutine(routineId: string): Promise<void> {
    const routines = await this.getRoutines();
    const filtered = routines.filter((r) => r.id !== routineId);
    await this.saveRoutines(filtered);
  },

  async getSessions(): Promise<WorkoutSession[]> {
    try {
      const data = await AsyncStorage.getItem(SESSIONS_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  async saveSession(session: WorkoutSession): Promise<void> {
    const sessions = await this.getSessions();
    const existingIndex = sessions.findIndex((s) => s.id === session.id);
    if (existingIndex >= 0) {
      sessions[existingIndex] = session;
    } else {
      sessions.unshift(session);
    }
    await AsyncStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
  },

  async getSetLogs(sessionId: string): Promise<WorkoutSetLog[]> {
    try {
      const data = await AsyncStorage.getItem(`${SETS_KEY}_${sessionId}`);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  async saveSetLog(sessionId: string, log: WorkoutSetLog): Promise<void> {
    const logs = await this.getSetLogs(sessionId);
    logs.push(log);
    await AsyncStorage.setItem(`${SETS_KEY}_${sessionId}`, JSON.stringify(logs));
  },

  async getCardioLogs(sessionId: string): Promise<CardioLogEntry[]> {
    try {
      const data = await AsyncStorage.getItem(`${CARDIO_KEY}_${sessionId}`);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  async saveCardioLog(sessionId: string, entry: CardioLogEntry): Promise<void> {
    const entries = await this.getCardioLogs(sessionId);
    entries.push(entry);
    await AsyncStorage.setItem(`${CARDIO_KEY}_${sessionId}`, JSON.stringify(entries));
  },

  /**
   * Séries de trabalho do exercício na sessão mais recente (diferente da atual) em que ele apareceu.
   * Alimenta a coluna "Anterior" da tabela de séries.
   */
  async getPreviousExerciseLogs(exerciseName: string, excludeSessionId?: string): Promise<WorkoutSetLog[]> {
    try {
      const sessions = await this.getSessions();
      for (const session of sessions) {
        if (session.id === excludeSessionId) continue;
        const logs = await this.getSetLogs(session.id);
        const working = logs.filter(
          (l) => l.exercise_name === exerciseName && l.set_type !== 'warmup' && l.set_type !== 'feeder'
        );
        if (working.length > 0) return working;
      }
      return [];
    } catch {
      return [];
    }
  },

  async getLastExerciseLog(exerciseName: string): Promise<WorkoutSetLog | null> {
    try {
      const sessions = await this.getSessions();
      for (const session of sessions) {
        const logs = await this.getSetLogs(session.id);
        const matchingLogs = logs.filter((l) => l.exercise_name === exerciseName);
        // Prefere a ultima serie de trabalho: aquecimento/feeder nao devem pre-preencher a carga.
        const workingLogs = matchingLogs.filter(
          (l) => l.set_type !== 'warmup' && l.set_type !== 'feeder'
        );
        const candidates = workingLogs.length > 0 ? workingLogs : matchingLogs;
        if (candidates.length > 0) {
          return candidates[candidates.length - 1];
        }
      }
      return null;
    } catch {
      return null;
    }
  },
};
