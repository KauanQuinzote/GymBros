import { ACHIEVEMENT_TRACKS, AchievementTrack } from './catalog';
import { AchievementStatus } from './types';

export const POINTS_PER_LEVEL = 100;
const ALMOST_THERE_LIMIT = 3;

export interface TrackSummary {
  track: AchievementTrack;
  /** Maior nível desbloqueado; null se nenhum. */
  current: AchievementStatus | null;
  /** Próximo nível bloqueado; null se a trilha estiver completa. */
  next: AchievementStatus | null;
  tiers: AchievementStatus[];
  unlockedTiers: number;
  completed: boolean;
  /** Trilha secreta ainda sem nenhum nível: a interface mostra "???". */
  hidden: boolean;
}

export interface AchievementsSummary {
  total: number;
  unlockedCount: number;
  /** Bro Points somados das conquistas desbloqueadas. */
  points: number;
  level: { level: number; intoLevel: number; perLevel: number };
  tracks: TrackSummary[];
  /** Próximas metas mais perto de desbloquear (só trilhas visíveis e já iniciadas). */
  almostThere: AchievementStatus[];
}

const summarizeTrack = (track: AchievementTrack, statuses: AchievementStatus[]): TrackSummary => {
  const tiers = statuses
    .filter((s) => s.achievement.track_id === track.id)
    .sort((a, b) => a.achievement.tier - b.achievement.tier);
  const unlocked = tiers.filter((s) => s.unlocked);
  const current = unlocked[unlocked.length - 1] ?? null;
  const next = tiers.find((s) => !s.unlocked) ?? null;
  return {
    track,
    current,
    next,
    tiers,
    unlockedTiers: unlocked.length,
    completed: next === null,
    hidden: Boolean(track.secret) && unlocked.length === 0,
  };
};

export function summarizeAchievements(statuses: AchievementStatus[]): AchievementsSummary {
  const unlocked = statuses.filter((s) => s.unlocked);
  const points = unlocked.reduce((sum, s) => sum + s.achievement.points_reward, 0);
  const tracks = ACHIEVEMENT_TRACKS.map((track) => summarizeTrack(track, statuses));
  const almostThere = tracks
    .filter((t) => !t.hidden && !t.track.secret && t.next && t.next.value > 0)
    .map((t) => t.next as AchievementStatus)
    .sort((a, b) => b.ratio - a.ratio)
    .slice(0, ALMOST_THERE_LIMIT);

  return {
    total: statuses.length,
    unlockedCount: unlocked.length,
    points,
    level: { level: Math.floor(points / POINTS_PER_LEVEL) + 1, intoLevel: points % POINTS_PER_LEVEL, perLevel: POINTS_PER_LEVEL },
    tracks,
    almostThere,
  };
}
