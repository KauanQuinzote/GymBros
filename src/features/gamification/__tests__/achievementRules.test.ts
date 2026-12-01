import {
  ACHIEVEMENTS,
  computeAchievementStats,
  emptyAchievementStats,
  evaluateAchievements,
  findNewUnlocks,
  meetsAchievement,
} from '../domain/achievements';
import { log, session } from '../__fixtures__/achievements';

const byId = (id: string) => {
  const found = ACHIEVEMENTS.find((a) => a.id === id);
  if (!found) throw new Error(id);
  return found;
};

describe('AchievementRulesEngine', () => {
  it("should unlock 'Century Club' when user logs 100 workouts", () => {
    const sessions = Array.from({ length: 100 }, (_, i) =>
      session(new Date(2026, 0, 1 + i, 18).toISOString(), [log('Supino', 40)])
    );
    const stats = computeAchievementStats({ sessions, routines: [], nudges: [] });
    expect(meetsAchievement(byId('consistency-workouts-100'), stats)).toBe(true);
    expect(meetsAchievement(byId('consistency-workouts-250'), stats)).toBe(false);
  });

  it("should unlock 'Iron Bro' when bench press exceeds 100kg", () => {
    const below = computeAchievementStats({ sessions: [session('2026-11-01T18:00', [log('Supino Reto', 97.5)])], routines: [], nudges: [] });
    const above = computeAchievementStats({ sessions: [session('2026-11-01T18:00', [log('Supino Reto', 100)])], routines: [], nudges: [] });
    expect(meetsAchievement(byId('challenges-iron-bro'), below)).toBe(false);
    expect(meetsAchievement(byId('challenges-iron-bro'), above)).toBe(true);
  });

  it('avalia progresso limitado ao alvo e marca desbloqueios', () => {
    const stats = { ...emptyAchievementStats(), workouts_completed: 12 };
    const result = evaluateAchievements(stats, {});
    const ten = result.find((s) => s.achievement.id === 'consistency-workouts-10');
    const fifty = result.find((s) => s.achievement.id === 'consistency-workouts-50');
    expect(ten).toMatchObject({ unlocked: true, value: 12, progress: 10, ratio: 1 });
    expect(fifty).toMatchObject({ unlocked: false, value: 12, progress: 12 });
    expect(fifty?.ratio).toBeCloseTo(0.24);
  });

  it('mantém desbloqueada uma conquista já salva, mesmo se a métrica cair', () => {
    const result = evaluateAchievements(emptyAchievementStats(), { 'consistency-streak-3': '2026-11-01T12:00:00.000Z' });
    expect(result.find((s) => s.achievement.id === 'consistency-streak-3')).toMatchObject({
      unlocked: true,
      unlocked_at: '2026-11-01T12:00:00.000Z',
    });
  });

  it('devolve só as conquistas novas, na ordem do catálogo', () => {
    const stats = { ...emptyAchievementStats(), workouts_completed: 10 };
    const fresh = findNewUnlocks(stats, { 'consistency-workouts-1': '2026-11-01T12:00:00.000Z' });
    expect(fresh.map((a) => a.id)).toEqual(['consistency-workouts-10']);
  });

  it('não desbloqueia nada sem histórico', () => {
    expect(findNewUnlocks(emptyAchievementStats(), {})).toEqual([]);
  });
});
