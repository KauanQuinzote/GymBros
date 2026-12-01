import { WorkoutSetLog } from '../../../shared/types';
import { WorkoutCalculatorService } from '../services/workoutCalculator';
import { computeExerciseProgress } from '../utils/workoutFormatters';

const makeLog = (overrides: Partial<WorkoutSetLog>): WorkoutSetLog => ({
  id: overrides.id ?? `log-${Math.random()}`,
  session_id: 's-1',
  exercise_name: 'Supino Reto',
  set_number: 1,
  weight_kg: 100,
  reps: 10,
  created_at: '2026-11-29T10:00:00.000Z',
  ...overrides,
});

describe('WorkoutCalculatorService (Strategy por set_type)', () => {
  describe('totalEffectiveVolume', () => {
    it('should exclude warmup sets from total effective workout volume calculation', () => {
      const logs = [
        makeLog({ set_type: 'warmup', weight_kg: 40, reps: 15 }),
        makeLog({ set_type: 'normal', weight_kg: 100, reps: 10 }),
        makeLog({ set_type: 'normal', weight_kg: 100, reps: 8 }),
      ];

      expect(WorkoutCalculatorService.totalEffectiveVolume(logs)).toBe(1800);
    });

    it('also excludes feeder sets from the effective volume', () => {
      const logs = [
        makeLog({ set_type: 'feeder', weight_kg: 80, reps: 3 }),
        makeLog({ set_type: 'normal', weight_kg: 100, reps: 5 }),
      ];

      expect(WorkoutCalculatorService.totalEffectiveVolume(logs)).toBe(500);
    });

    it('treats legacy logs without set_type as normal working sets', () => {
      const logs = [makeLog({ weight_kg: 60, reps: 10 })];

      expect(WorkoutCalculatorService.totalEffectiveVolume(logs)).toBe(600);
    });

    it('sums the top set plus every drop of a dropset', () => {
      const logs = [
        makeLog({
          set_type: 'dropset',
          weight_kg: 100,
          reps: 8,
          dropset_subsets: [
            { weight_kg: 80, reps: 6 },
            { weight_kg: 60, reps: 6 },
          ],
        }),
      ];

      expect(WorkoutCalculatorService.totalEffectiveVolume(logs)).toBe(800 + 480 + 360);
    });

    it('counts biset sets as regular working volume', () => {
      const logs = [makeLog({ set_type: 'biset', weight_kg: 30, reps: 12, biset_linked_exercise: 'Crucifixo' })];

      expect(WorkoutCalculatorService.totalEffectiveVolume(logs)).toBe(360);
    });
  });

  describe('estimateOneRepMax', () => {
    it('uses the Epley formula for working sets', () => {
      expect(WorkoutCalculatorService.estimateOneRepMax(makeLog({ weight_kg: 100, reps: 10 }))).toBeCloseTo(133.3, 1);
    });

    it('returns the lifted weight itself for a single rep', () => {
      expect(WorkoutCalculatorService.estimateOneRepMax(makeLog({ weight_kg: 140, reps: 1 }))).toBe(140);
    });

    it('returns null for warmup and feeder sets', () => {
      expect(WorkoutCalculatorService.estimateOneRepMax(makeLog({ set_type: 'warmup' }))).toBeNull();
      expect(WorkoutCalculatorService.estimateOneRepMax(makeLog({ set_type: 'feeder' }))).toBeNull();
    });

    it('uses only the top set of a dropset (drops never inflate 1RM)', () => {
      const dropset = makeLog({
        set_type: 'dropset',
        weight_kg: 100,
        reps: 10,
        dropset_subsets: [{ weight_kg: 120, reps: 10 }],
      });

      expect(WorkoutCalculatorService.estimateOneRepMax(dropset)).toBeCloseTo(133.3, 1);
    });

    it('bestOneRepMax ignores warmups and returns null when no working set exists', () => {
      expect(WorkoutCalculatorService.bestOneRepMax([makeLog({ set_type: 'warmup' })])).toBeNull();
      expect(
        WorkoutCalculatorService.bestOneRepMax([
          makeLog({ set_type: 'warmup', weight_kg: 200, reps: 5 }),
          makeLog({ weight_kg: 100, reps: 1 }),
          makeLog({ weight_kg: 90, reps: 5 }),
        ])
      ).toBe(105);
    });
  });

  describe('isWorkingSet / isPrEligible', () => {
    it('flags warmup and feeder as non-working and non PR eligible', () => {
      expect(WorkoutCalculatorService.isWorkingSet('warmup')).toBe(false);
      expect(WorkoutCalculatorService.isWorkingSet('feeder')).toBe(false);
      expect(WorkoutCalculatorService.isWorkingSet('dropset')).toBe(true);
      expect(WorkoutCalculatorService.isWorkingSet(undefined)).toBe(true);
      expect(WorkoutCalculatorService.isPrEligible('warmup')).toBe(false);
      expect(WorkoutCalculatorService.isPrEligible('biset')).toBe(true);
    });
  });
});

describe('computeExerciseProgress com séries avançadas', () => {
  it('does not count warmup/feeder sets towards the target sets', () => {
    const logs = [
      makeLog({ set_type: 'warmup' }),
      makeLog({ set_type: 'feeder' }),
      makeLog({ set_type: 'normal' }),
      makeLog({ set_type: 'dropset', dropset_subsets: [{ weight_kg: 50, reps: 10 }] }),
    ];

    expect(computeExerciseProgress(logs, 'Supino Reto', 4)).toEqual({
      completed: 2,
      target: 4,
      ratio: 0.5,
      isDone: false,
    });
  });
});
