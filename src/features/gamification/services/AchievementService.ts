import {
  Achievement,
  AchievementStatsInput,
  computeAchievementStats,
  findNewUnlocks,
} from '../domain/achievements';
import { AchievementStateRepository } from '../repositories/AchievementStateRepository';
import { AchievementInputLoader } from './AchievementInputLoader';

export type GrantPoints = (points: number) => Promise<void>;

export interface AchievementSyncResult {
  /** Conquistas novas desta avaliação (vazio no cálculo inicial). */
  newlyUnlocked: Achievement[];
  pointsGranted: number;
  /** true quando esta foi a primeira avaliação do perfil. */
  baseline: boolean;
  baselineCount: number;
}

export type AchievementEvent =
  | { type: 'baseline'; profileId: string; count: number }
  | { type: 'unlocked'; profileId: string; achievements: Achievement[] };

type Listener = (event: AchievementEvent) => void;

const listeners = new Set<Listener>();
const queues = new Map<string, Promise<unknown>>();

const emit = (event: AchievementEvent) => listeners.forEach((listener) => listener(event));

/** Serializa as avaliações de um perfil: duas chamadas simultâneas nunca leem o mesmo estado antigo. */
const runExclusive = <T>(profileId: string, task: () => Promise<T>): Promise<T> => {
  const previous = queues.get(profileId) ?? Promise.resolve();
  const next = previous.catch(() => undefined).then(task);
  queues.set(profileId, next);
  return next.finally(() => {
    if (queues.get(profileId) === next) queues.delete(profileId);
  });
};

async function evaluate(
  profileId: string,
  input: AchievementStatsInput,
  grantPoints?: GrantPoints,
  now: Date = new Date()
): Promise<AchievementSyncResult> {
  const state = await AchievementStateRepository.get(profileId);
  const fresh = findNewUnlocks(computeAchievementStats(input), state.unlocked);
  const at = now.toISOString();
  const unlocked = { ...state.unlocked, ...Object.fromEntries(fresh.map((a) => [a.id, at])) };

  if (!state.initialized_at) {
    await AchievementStateRepository.save(profileId, { unlocked, initialized_at: at });
    emit({ type: 'baseline', profileId, count: fresh.length });
    return { newlyUnlocked: [], pointsGranted: 0, baseline: true, baselineCount: fresh.length };
  }
  if (fresh.length === 0) return { newlyUnlocked: [], pointsGranted: 0, baseline: false, baselineCount: 0 };

  // Salva antes de creditar: se o crédito falhar, a conquista não volta a pagar pontos.
  await AchievementStateRepository.save(profileId, { ...state, unlocked });
  const points = fresh.reduce((sum, a) => sum + a.points_reward, 0);
  let pointsGranted = 0;
  if (grantPoints) {
    try {
      await grantPoints(points);
      pointsGranted = points;
    } catch (error) {
      console.warn('[Conquistas] Falha ao creditar pontos:', error);
    }
  }
  emit({ type: 'unlocked', profileId, achievements: fresh });
  return { newlyUnlocked: fresh, pointsGranted, baseline: false, baselineCount: 0 };
}

/**
 * Orquestra o desbloqueio: avalia o histórico, salva os desbloqueios, credita os pontos uma única
 * vez e avisa a interface. A primeira avaliação de um perfil é o cálculo inicial, sem pontos.
 */
export const AchievementService = {
  sync(profileId: string, input: AchievementStatsInput, grantPoints?: GrantPoints, now?: Date) {
    return runExclusive(profileId, () => evaluate(profileId, input, grantPoints, now));
  },

  /** Carrega o histórico local do perfil e avalia. */
  async syncProfile(profileId: string, grantPoints?: GrantPoints): Promise<AchievementSyncResult> {
    const input = await AchievementInputLoader.load(profileId);
    return this.sync(profileId, input, grantPoints);
  },

  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  /** Apenas para testes. */
  resetForTests() {
    listeners.clear();
    queues.clear();
  },
};
