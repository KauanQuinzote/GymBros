import {
  Achievement,
  AchievementStatsInput,
  AchievementStatus,
  computeAchievementStats,
  evaluateAchievements,
  findNewUnlocks,
  summarizeAchievements,
  UnlockedAchievements,
} from '../domain/achievements';
import { AchievementState, AchievementStateRepository } from '../repositories/AchievementStateRepository';
import { AchievementInputLoader } from './AchievementInputLoader';

export type GrantPoints = (points: number) => Promise<void>;

export interface AchievementSyncResult {
  /** Conquistas novas desta avaliação (vazio no cálculo inicial). */
  newlyUnlocked: Achievement[];
  pointsGranted: number;
  /** true quando esta foi a primeira avaliação do perfil. */
  baseline: boolean;
  baselineCount: number;
  /** Meta mais perto de desbloquear depois desta avaliação ("Quase lá"). */
  nextGoal: AchievementStatus | null;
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

export interface AchievementSyncOptions {
  /**
   * Sessão que acabou de terminar. Se o perfil ainda não tem cálculo inicial, ela fica fora dele
   * e conta como conquista nova (com pontos), em vez de ser absorvida pelo histórico.
   */
  excludeSessionId?: string;
}

const withUnlocked = (unlocked: UnlockedAchievements, achievements: Achievement[], at: string) => ({
  ...unlocked,
  ...Object.fromEntries(achievements.map((a) => [a.id, at])),
});

/** Cálculo inicial: marca o que o histórico já merece, sem pontos e sem celebração. */
async function initialize(profileId: string, state: AchievementState, input: AchievementStatsInput, at: string) {
  const earned = findNewUnlocks(computeAchievementStats(input), state.unlocked);
  const next: AchievementState = {
    unlocked: withUnlocked(state.unlocked, earned, at),
    initialized_at: at,
    baseline_count: earned.length,
    baseline_seen: earned.length === 0,
  };
  await AchievementStateRepository.save(profileId, next);
  emit({ type: 'baseline', profileId, count: earned.length });
  return { state: next, count: earned.length };
}

async function evaluate(
  profileId: string,
  input: AchievementStatsInput,
  grantPoints?: GrantPoints,
  now: Date = new Date(),
  options: AchievementSyncOptions = {}
): Promise<AchievementSyncResult> {
  const at = now.toISOString();
  let state = await AchievementStateRepository.get(profileId);
  let baselineCount = 0;
  const baseline = !state.initialized_at;
  if (baseline) {
    const history = options.excludeSessionId
      ? { ...input, sessions: input.sessions.filter((d) => d.session.id !== options.excludeSessionId) }
      : input;
    ({ state, count: baselineCount } = await initialize(profileId, state, history, at));
  }

  const stats = computeAchievementStats(input);
  const fresh = findNewUnlocks(stats, state.unlocked);
  const unlocked = withUnlocked(state.unlocked, fresh, at);
  const nextGoal = summarizeAchievements(evaluateAchievements(stats, unlocked)).almostThere[0] ?? null;
  const summary = { baseline, baselineCount, nextGoal };
  if (fresh.length === 0) return { newlyUnlocked: [], pointsGranted: 0, ...summary };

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
  return { newlyUnlocked: fresh, pointsGranted, ...summary };
}

/**
 * Orquestra o desbloqueio: avalia o histórico, salva os desbloqueios, credita os pontos uma única
 * vez e avisa a interface. A primeira avaliação de um perfil é o cálculo inicial, sem pontos.
 */
export const AchievementService = {
  sync(
    profileId: string,
    input: AchievementStatsInput,
    grantPoints?: GrantPoints,
    now?: Date,
    options?: AchievementSyncOptions
  ) {
    return runExclusive(profileId, () => evaluate(profileId, input, grantPoints, now, options));
  },

  /** Carrega o histórico local do perfil e avalia. */
  async syncProfile(
    profileId: string,
    grantPoints?: GrantPoints,
    options?: AchievementSyncOptions
  ): Promise<AchievementSyncResult> {
    const input = await AchievementInputLoader.load(profileId);
    return this.sync(profileId, input, grantPoints, undefined, options);
  },

  /** Faz o cálculo inicial do perfil se ele ainda não existir (ao entrar no app). Não credita nada. */
  ensureBaseline(
    profileId: string,
    load: (id: string) => Promise<AchievementStatsInput> = AchievementInputLoader.load
  ): Promise<void> {
    return runExclusive(profileId, async () => {
      const state = await AchievementStateRepository.get(profileId);
      if (state.initialized_at) return;
      await initialize(profileId, state, await load(profileId), new Date().toISOString());
    });
  },

  /** Devolve quantas conquistas o cálculo inicial marcou, só na primeira vez que é chamado. */
  takeBaselineNotice(profileId: string): Promise<number> {
    return runExclusive(profileId, async () => {
      const state = await AchievementStateRepository.get(profileId);
      if (state.baseline_seen || state.baseline_count === 0) return 0;
      await AchievementStateRepository.save(profileId, { ...state, baseline_seen: true });
      return state.baseline_count;
    });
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
