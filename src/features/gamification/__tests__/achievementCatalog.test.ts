import { ACHIEVEMENTS, ACHIEVEMENT_TRACKS, AchievementSchema, TIER_REWARDS } from '../domain/achievements';

describe('catálogo de conquistas', () => {
  it('tem pelo menos 50 conquistas válidas no schema', () => {
    expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(50);
    ACHIEVEMENTS.forEach((a) => expect(() => AchievementSchema.parse(a)).not.toThrow());
  });

  it('usa ids únicos e estáveis', () => {
    const ids = ACHIEVEMENTS.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain('consistency-workouts-100');
    expect(ids).toContain('challenges-iron-bro');
  });

  it('cobre as cinco categorias da issue', () => {
    const categories = new Set(ACHIEVEMENTS.map((a) => a.category));
    expect([...categories].sort()).toEqual(['cardio', 'challenges', 'consistency', 'social', 'strength']);
  });

  it('cada trilha tem níveis em ordem crescente, com recompensa por nível', () => {
    ACHIEVEMENT_TRACKS.forEach((track) => {
      const tiers = ACHIEVEMENTS.filter((a) => a.track_id === track.id).sort((a, b) => a.tier - b.tier);
      expect(tiers.length).toBe(track.tiers.length);
      tiers.forEach((a, i) => {
        expect(a.tier).toBe(i + 1);
        if (i > 0) expect(a.required_progress).toBeGreaterThan(tiers[i - 1].required_progress);
        expect(a.points_reward).toBe(track.tiers.length === 1 ? 50 : TIER_REWARDS[i]);
        expect(a.is_secret).toBe(track.secret ?? false);
      });
    });
  });

  it('nomeia o Century Club e o Iron Bro como na issue', () => {
    expect(ACHIEVEMENTS.find((a) => a.id === 'consistency-workouts-100')?.name).toBe('Century Club');
    expect(ACHIEVEMENTS.find((a) => a.id === 'challenges-iron-bro')?.name).toBe('Iron Bro');
  });

  it('não usa emojis em nomes e descrições', () => {
    const emoji = /\p{Extended_Pictographic}/u;
    ACHIEVEMENTS.forEach((a) => {
      expect(emoji.test(a.name)).toBe(false);
      expect(emoji.test(a.description)).toBe(false);
    });
  });
});
