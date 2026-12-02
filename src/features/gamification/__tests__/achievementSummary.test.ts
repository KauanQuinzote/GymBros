import {
  ACHIEVEMENT_TRACKS,
  emptyAchievementStats,
  evaluateAchievements,
  summarizeAchievements,
} from '../domain/achievements';

const summary = (stats: Partial<ReturnType<typeof emptyAchievementStats>>, unlocked = {}) =>
  summarizeAchievements(evaluateAchievements({ ...emptyAchievementStats(), ...stats }, unlocked));

describe('summarizeAchievements', () => {
  it('conta desbloqueadas, total e pontos ganhos com conquistas', () => {
    const s = summary({ workouts_completed: 10 });
    expect(s.unlockedCount).toBe(2);
    expect(s.total).toBeGreaterThanOrEqual(50);
    expect(s.points).toBe(35);
  });

  it('calcula o nível a cada 100 pontos de conquista', () => {
    expect(summary({}).level).toEqual({ level: 1, intoLevel: 0, perLevel: 100 });
    expect(summary({ workouts_completed: 25, max_weight_kg: 100 }).level).toEqual({ level: 3, intoLevel: 70, perLevel: 100 });
  });

  it('resume cada trilha com o nível atual e a próxima meta', () => {
    const s = summary({ workouts_completed: 12 });
    const track = s.tracks.find((t) => t.track.id === 'consistency-workouts');
    expect(track?.current?.achievement.name).toBe('Dez Treinos');
    expect(track?.next?.achievement.name).toBe('Pegando o Ritmo');
    expect(track?.unlockedTiers).toBe(2);
    expect(s.tracks).toHaveLength(ACHIEVEMENT_TRACKS.length);
  });

  it('trilha completa não tem próxima meta', () => {
    const s = summary({ max_bench_kg: 120 });
    const track = s.tracks.find((t) => t.track.id === 'challenges-iron-bro');
    expect(track?.current?.achievement.name).toBe('Iron Bro');
    expect(track?.next).toBeNull();
    expect(track?.completed).toBe(true);
  });

  it('esconde trilhas secretas até o primeiro nível', () => {
    const hidden = summary({ early_workouts: 0 }).tracks.find((t) => t.track.id === 'challenges-early');
    const shown = summary({ early_workouts: 1 }).tracks.find((t) => t.track.id === 'challenges-early');
    expect(hidden?.hidden).toBe(true);
    expect(shown?.hidden).toBe(false);
  });

  it('"Quase lá" traz as 3 metas mais perto, sem secretas e sem as que não começaram', () => {
    const s = summary({ workouts_completed: 9, best_streak_days: 2, working_sets: 10, early_workouts: 0, max_prs_in_session: 2 });
    expect(s.almostThere.map((x) => x.achievement.id)).toEqual([
      'consistency-workouts-10',
      'consistency-streak-3',
      'strength-working-sets-50',
    ]);
  });
});
