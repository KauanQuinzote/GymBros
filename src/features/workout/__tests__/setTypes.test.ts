import {
  AdvancedSetOptionsSchema,
  SetTypeSchema,
  WorkoutSetSchema,
  suggestNextDropWeight,
} from '../domain/setTypes';
import { getBisetRoundState, resolveDefaultBisetPartner } from '../domain/bisetFlow';
import { WorkoutSetLog } from '../../../shared/types';

describe('setTypes domain', () => {
  it('accepts only the five supported set types', () => {
    expect(SetTypeSchema.options).toEqual(['normal', 'warmup', 'feeder', 'dropset', 'biset']);
    expect(SetTypeSchema.safeParse('superset').success).toBe(false);
  });

  it('validates a dropset set with independent loads and reps per drop', () => {
    const parsed = WorkoutSetSchema.safeParse({
      id: 'log-1',
      exercise_name: 'Supino Reto',
      set_number: 1,
      set_type: 'dropset',
      weight_kg: 100,
      reps: 8,
      dropset_subsets: [
        { weight_kg: 80, reps: 6 },
        { weight_kg: 60, reps: 10 },
      ],
    });

    expect(parsed.success).toBe(true);
  });

  it('defaults set_type to normal and completed to false', () => {
    const parsed = WorkoutSetSchema.parse({
      id: 'log-1',
      exercise_name: 'Supino Reto',
      set_number: 1,
      weight_kg: 100,
      reps: 8,
    });

    expect(parsed.set_type).toBe('normal');
    expect(parsed.completed).toBe(false);
  });

  describe('AdvancedSetOptionsSchema', () => {
    it('requires at least one drop for a dropset', () => {
      expect(AdvancedSetOptionsSchema.safeParse({ setType: 'dropset', dropsetSubsets: [] }).success).toBe(false);
      expect(
        AdvancedSetOptionsSchema.safeParse({ setType: 'dropset', dropsetSubsets: [{ weight_kg: 50, reps: 8 }] }).success
      ).toBe(true);
    });

    it('requires the linked exercise for a biset', () => {
      expect(AdvancedSetOptionsSchema.safeParse({ setType: 'biset' }).success).toBe(false);
      expect(AdvancedSetOptionsSchema.safeParse({ setType: 'biset', bisetLinkedExercise: 'Crucifixo' }).success).toBe(true);
    });

    it('rejects negative loads and non-positive reps inside drops', () => {
      expect(
        AdvancedSetOptionsSchema.safeParse({ setType: 'dropset', dropsetSubsets: [{ weight_kg: -5, reps: 8 }] }).success
      ).toBe(false);
      expect(
        AdvancedSetOptionsSchema.safeParse({ setType: 'dropset', dropsetSubsets: [{ weight_kg: 40, reps: 0 }] }).success
      ).toBe(false);
    });
  });

  it('suggests the next drop at ~80% rounded down to 2.5 kg plates', () => {
    expect(suggestNextDropWeight(100)).toBe(80);
    expect(suggestNextDropWeight(57)).toBe(45);
    expect(suggestNextDropWeight(0)).toBe(0);
  });
});

describe('bisetFlow', () => {
  it('pairs with the next exercise, or the previous one for the last exercise', () => {
    expect(resolveDefaultBisetPartner(3, 0)).toBe(1);
    expect(resolveDefaultBisetPartner(3, 2)).toBe(1);
    expect(resolveDefaultBisetPartner(1, 0)).toBe(-1);
  });

  const makeBiset = (exercise: string, linked: string): WorkoutSetLog => ({
    id: `${exercise}-${Math.random()}`,
    session_id: 's-1',
    exercise_name: exercise,
    set_number: 1,
    weight_kg: 20,
    reps: 12,
    set_type: 'biset',
    biset_linked_exercise: linked,
    created_at: '2026-11-29T10:00:00.000Z',
  });

  it('detects the first half of a round when both sides have the same biset count', () => {
    expect(getBisetRoundState([], 'Supino', 'Crucifixo')).toEqual({ isFirstHalf: true });
  });

  it('detects the second half of a round when the partner is one set behind', () => {
    const logs = [makeBiset('Supino', 'Crucifixo')];

    expect(getBisetRoundState(logs, 'Crucifixo', 'Supino')).toEqual({ isFirstHalf: false });
    expect(getBisetRoundState([...logs, makeBiset('Crucifixo', 'Supino')], 'Supino', 'Crucifixo')).toEqual({
      isFirstHalf: true,
    });
  });
});
