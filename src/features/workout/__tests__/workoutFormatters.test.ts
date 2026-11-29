import { WorkoutRoutine, WorkoutSession, WorkoutSetLog } from '../../../shared/types';
import {
  getRoutineSummary,
  formatDuration,
  stepWeightKg,
  stepReps,
  computeExerciseProgress,
  createFreeWorkoutRoutine,
  generateUuid,
  toSupabaseSessionPayload,
} from '../utils/workoutFormatters';

const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

describe('workoutFormatters (Slice 1A)', () => {
  describe('getRoutineSummary', () => {
    it('returns exerciseCount and totalSets summing defaultSets across exercises', () => {
      const routine: WorkoutRoutine = {
        id: 'r-1',
        title: 'Push A',
        target_muscle: 'Peito',
        exercises: [
          { id: 'e-1', name: 'Supino Reto', defaultSets: 4, defaultReps: 10, targetMuscle: 'Peito' },
          { id: 'e-2', name: 'Crucifixo', defaultSets: 3, defaultReps: 12, targetMuscle: 'Peito' },
          { id: 'e-3', name: 'Tríceps Corda', defaultSets: 3, defaultReps: 12, targetMuscle: 'Tríceps' },
        ],
      };

      expect(getRoutineSummary(routine)).toEqual({
        exerciseCount: 3,
        totalSets: 10,
      });
    });

    it('returns zero counts for a routine without exercises', () => {
      const routine: WorkoutRoutine = {
        id: 'r-empty',
        title: 'Vazia',
        target_muscle: 'Geral',
        exercises: [],
      };

      expect(getRoutineSummary(routine)).toEqual({
        exerciseCount: 0,
        totalSets: 0,
      });
    });
  });

  describe('formatDuration', () => {
    it('formats elapsed time under 1 hour as MM:SS', () => {
      const startedAt = '2026-11-28T10:00:00.000Z';
      const nowMs = Date.parse('2026-11-28T10:05:09.000Z');

      expect(formatDuration(startedAt, nowMs)).toBe('05:09');
    });

    it('formats elapsed time of 1 hour or more as HH:MM:SS', () => {
      const startedAt = '2026-11-28T10:00:00.000Z';
      const exactHourMs = Date.parse('2026-11-28T11:00:00.000Z');
      const overHourMs = Date.parse('2026-11-28T11:05:09.000Z');

      expect(formatDuration(startedAt, exactHourMs)).toBe('01:00:00');
      expect(formatDuration(startedAt, overHourMs)).toBe('01:05:09');
    });

    it('clamps negative elapsed time to 00:00', () => {
      const startedAt = '2026-11-28T10:05:00.000Z';
      const earlierNowMs = Date.parse('2026-11-28T10:00:00.000Z');

      expect(formatDuration(startedAt, earlierNowMs)).toBe('00:00');
    });
  });

  describe('stepWeightKg', () => {
    it('increments weight and omits trailing .0 when whole number', () => {
      expect(stepWeightKg('20', 2.5)).toBe('22.5');
      expect(stepWeightKg('22.5', 2.5)).toBe('25');
    });

    it('decrements weight and clamps to minimum 0', () => {
      expect(stepWeightKg('2.5', -2.5)).toBe('0');
      expect(stepWeightKg('0', -2.5)).toBe('0');
      expect(stepWeightKg('1', -2.5)).toBe('0');
    });

    it('treats empty or invalid input as 0 before applying delta', () => {
      expect(stepWeightKg('', 2.5)).toBe('2.5');
      expect(stepWeightKg('', -2.5)).toBe('0');
      expect(stepWeightKg('abc', 5)).toBe('5');
    });
  });

  describe('stepReps', () => {
    it('increments and decrements integer reps', () => {
      expect(stepReps('10', 1)).toBe('11');
      expect(stepReps('10', -1)).toBe('9');
    });

    it('clamps reps to minimum 1 and handles invalid input', () => {
      expect(stepReps('1', -1)).toBe('1');
      expect(stepReps('0', -2)).toBe('1');
      expect(stepReps('', 1)).toBe('1');
      expect(stepReps('', -1)).toBe('1');
    });
  });

  describe('computeExerciseProgress', () => {
    const makeLog = (id: string, exerciseName: string): WorkoutSetLog => ({
      id,
      session_id: 's-1',
      exercise_name: exerciseName,
      set_number: 1,
      weight_kg: 60,
      reps: 10,
      created_at: '2026-11-28T10:00:00.000Z',
    });

    it('counts logs only for the specified exercise and computes ratio and isDone', () => {
      const logs = [
        makeLog('l-1', 'Supino Reto'),
        makeLog('l-2', 'Crucifixo'),
        makeLog('l-3', 'Supino Reto'),
      ];

      expect(computeExerciseProgress(logs, 'Supino Reto', 4)).toEqual({
        completed: 2,
        target: 4,
        ratio: 0.5,
        isDone: false,
      });
    });

    it('caps ratio at 1 and marks isDone true when completed >= target', () => {
      const logs = [
        makeLog('l-1', 'Supino Reto'),
        makeLog('l-2', 'Supino Reto'),
        makeLog('l-3', 'Supino Reto'),
        makeLog('l-4', 'Supino Reto'),
        makeLog('l-5', 'Supino Reto'),
      ];

      expect(computeExerciseProgress(logs, 'Supino Reto', 4)).toEqual({
        completed: 5,
        target: 4,
        ratio: 1,
        isDone: true,
      });
    });

    it('normalizes targetSets below 1 to 1', () => {
      const logs = [makeLog('l-1', 'Supino Reto')];

      expect(computeExerciseProgress(logs, 'Supino Reto', 0)).toEqual({
        completed: 1,
        target: 1,
        ratio: 1,
        isDone: true,
      });
    });
  });

  describe('createFreeWorkoutRoutine', () => {
    it('creates an ephemeral Treino Livre routine with default exercise and optional profileId', () => {
      const routine = createFreeWorkoutRoutine('bro-42');

      expect(routine.id.startsWith('free_')).toBe(true);
      expect(routine.title).toBe('Treino Livre');
      expect(routine.target_muscle).toBe('Geral');
      expect(routine.created_by).toBe('bro-42');
      expect(routine.exercises).toEqual([
        {
          id: 'free-ex-1',
          name: 'Treino Livre',
          defaultSets: 4,
          defaultReps: 10,
          targetMuscle: 'Geral',
        },
      ]);
    });

    it('allows omitting profileId', () => {
      const routine = createFreeWorkoutRoutine();

      expect(routine.id.startsWith('free_')).toBe(true);
      expect(routine.created_by).toBeUndefined();
    });
  });

  describe('generateUuid', () => {
    it('returns a valid RFC 4122 v4 UUID string', () => {
      const uuid = generateUuid();
      expect(uuid).toMatch(UUID_V4_REGEX);
    });

    it('generates distinct values across calls', () => {
      const first = generateUuid();
      const second = generateUuid();
      const third = generateUuid();

      expect(first).not.toBe(second);
      expect(second).not.toBe(third);
      expect(first).not.toBe(third);
    });
  });

  describe('toSupabaseSessionPayload', () => {
    it('returns all WorkoutSession fields except routine_id', () => {
      const session: WorkoutSession = {
        id: '11111111-1111-4111-8111-111111111111',
        user_id: '22222222-2222-4222-8222-222222222222',
        routine_id: '33333333-3333-4333-8333-333333333333',
        routine_name: 'Push A',
        status: 'in_progress',
        current_exercise: 'Supino Reto',
        current_set: 2,
        current_weight_kg: 80,
        bro_points_earned: 60,
        started_at: '2026-11-28T10:00:00.000Z',
        ended_at: '2026-11-28T11:00:00.000Z',
      };

      const payload = toSupabaseSessionPayload(session);

      expect(payload).not.toHaveProperty('routine_id');
      expect(payload).toEqual({
        id: '11111111-1111-4111-8111-111111111111',
        user_id: '22222222-2222-4222-8222-222222222222',
        routine_name: 'Push A',
        status: 'in_progress',
        current_exercise: 'Supino Reto',
        current_set: 2,
        current_weight_kg: 80,
        bro_points_earned: 60,
        started_at: '2026-11-28T10:00:00.000Z',
        ended_at: '2026-11-28T11:00:00.000Z',
      });
    });
  });
});

describe('[Cyclomatic Coverage] workoutFormatters', () => {
  const makeLog = (id: string, exerciseName: string): WorkoutSetLog => ({
    id,
    session_id: 's-1',
    exercise_name: exerciseName,
    set_number: 1,
    weight_kg: 60,
    reps: 10,
    created_at: '2026-11-28T10:00:00.000Z',
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('getRoutineSummary branches & boundaries', () => {
    it('falls back to empty list when exercises is nullish', () => {
      const routine = {
        id: 'r-nullish',
        title: 'Sem Lista',
        target_muscle: 'Geral',
        exercises: undefined,
      } as unknown as WorkoutRoutine;

      expect(getRoutineSummary(routine)).toEqual({
        exerciseCount: 0,
        totalSets: 0,
      });
    });

    it('handles single-exercise routine and empty routine', () => {
      const emptyRoutine: WorkoutRoutine = {
        id: 'r-0',
        title: 'Vazio',
        target_muscle: 'Geral',
        exercises: [],
      };
      const singleRoutine: WorkoutRoutine = {
        id: 'r-1',
        title: 'Único',
        target_muscle: 'Pernas',
        exercises: [
          { id: 'e-1', name: 'Agachamento', defaultSets: 5, defaultReps: 8, targetMuscle: 'Pernas' },
        ],
      };

      expect(getRoutineSummary(emptyRoutine)).toEqual({ exerciseCount: 0, totalSets: 0 });
      expect(getRoutineSummary(singleRoutine)).toEqual({ exerciseCount: 1, totalSets: 5 });
    });

    it('falls back to 0 when defaultSets is missing, 0, or NaN', () => {
      const routine = {
        id: 'r-missing-sets',
        title: 'Misto',
        target_muscle: 'Costas',
        exercises: [
          { id: 'e-1', name: 'Remada', defaultSets: undefined, defaultReps: 10, targetMuscle: 'Costas' },
          { id: 'e-2', name: 'Pulley', defaultSets: 0, defaultReps: 12, targetMuscle: 'Costas' },
          { id: 'e-3', name: 'Barra', defaultSets: Number.NaN, defaultReps: 8, targetMuscle: 'Costas' },
          { id: 'e-4', name: 'Rosca', defaultSets: 3, defaultReps: 12, targetMuscle: 'Bíceps' },
        ],
      } as unknown as WorkoutRoutine;

      expect(getRoutineSummary(routine)).toEqual({
        exerciseCount: 4,
        totalSets: 3,
      });
    });
  });

  describe('formatDuration branches & boundaries', () => {
    it('returns 00:00 for invalid ISO strings or empty startedAtIso', () => {
      expect(formatDuration('', 1_700_000_000_000)).toBe('00:00');
      expect(formatDuration('not-a-valid-date', 1_700_000_000_000)).toBe('00:00');
      expect(formatDuration('2026-13-45T99:99:99.000Z', 1_700_000_000_000)).toBe('00:00');
    });

    it('clamps negative elapsed time and sub-second elapsed time to 00:00', () => {
      const startedAt = '2026-11-28T10:00:00.000Z';
      const startMs = Date.parse(startedAt);

      expect(formatDuration(startedAt, startMs - 1)).toBe('00:00');
      expect(formatDuration(startedAt, startMs - 60_000)).toBe('00:00');
      expect(formatDuration(startedAt, startMs)).toBe('00:00');
      expect(formatDuration(startedAt, startMs + 999)).toBe('00:00');
    });

    it('switches from MM:SS to HH:MM:SS at exact 3599s vs 3600s vs 3601s boundary', () => {
      const startedAt = '2026-11-28T10:00:00.000Z';
      const startMs = Date.parse(startedAt);

      expect(formatDuration(startedAt, startMs + 3599 * 1000)).toBe('59:59');
      expect(formatDuration(startedAt, startMs + 3600 * 1000)).toBe('01:00:00');
      expect(formatDuration(startedAt, startMs + 3601 * 1000)).toBe('01:00:01');
      expect(formatDuration(startedAt, startMs + 36000 * 1000)).toBe('10:00:00');
    });

    it('uses Date.now() when nowMs is omitted', () => {
      const startedAt = '2026-11-28T10:00:00.000Z';
      const startMs = Date.parse(startedAt);
      jest.spyOn(Date, 'now').mockReturnValue(startMs + 125 * 1000);

      expect(formatDuration(startedAt)).toBe('02:05');
    });
  });

  describe('stepWeightKg branches & boundaries', () => {
    it('treats empty, whitespace, and non-numeric strings as 0 before stepping', () => {
      expect(stepWeightKg('', 0)).toBe('0');
      expect(stepWeightKg('   ', 5)).toBe('5');
      expect(stepWeightKg('NaN', 2.5)).toBe('2.5');
      expect(stepWeightKg('abc', -1)).toBe('0');
    });

    it('clamps negative sums to 0 and preserves exact 0 boundary', () => {
      expect(stepWeightKg('-5', 2)).toBe('0');
      expect(stepWeightKg('0', -0.5)).toBe('0');
      expect(stepWeightKg('0', 0)).toBe('0');
      expect(stepWeightKg('0', 0.25)).toBe('0.25');
    });

    it('rounds to two decimal places and omits trailing zeroes', () => {
      expect(stepWeightKg('0.1', 0.2)).toBe('0.3');
      expect(stepWeightKg('10.125', 0)).toBe('10.13');
      expect(stepWeightKg('19.5', 0.5)).toBe('20');
    });
  });

  describe('stepReps branches & boundaries', () => {
    it('treats empty, whitespace, and invalid numeric strings as 0 and clamps to minimum 1', () => {
      expect(stepReps('', 0)).toBe('1');
      expect(stepReps('   ', -3)).toBe('1');
      expect(stepReps('xyz', 4)).toBe('4');
      expect(stepReps('xyz', 1)).toBe('1');
    });

    it('enforces minimum 1 across boundary transitions (0, 1, 2)', () => {
      expect(stepReps('-4', 2)).toBe('1');
      expect(stepReps('0', 0)).toBe('1');
      expect(stepReps('1', 0)).toBe('1');
      expect(stepReps('2', -1)).toBe('1');
      expect(stepReps('1', 1)).toBe('2');
    });

    it('parses base-10 integer prefix from decimal string', () => {
      expect(stepReps('8.9', 1)).toBe('9');
    });
  });

  describe('computeExerciseProgress branches & boundaries', () => {
    it('clamps targetSets <= 0 to 1 and compares against boundary targetSets = 1 and 2', () => {
      expect(computeExerciseProgress([], 'Agachamento', -3)).toEqual({
        completed: 0,
        target: 1,
        ratio: 0,
        isDone: false,
      });
      expect(computeExerciseProgress([], 'Agachamento', 0)).toEqual({
        completed: 0,
        target: 1,
        ratio: 0,
        isDone: false,
      });
      expect(computeExerciseProgress([makeLog('1', 'Agachamento')], 'Agachamento', 1)).toEqual({
        completed: 1,
        target: 1,
        ratio: 1,
        isDone: true,
      });
      expect(computeExerciseProgress([makeLog('1', 'Agachamento')], 'Agachamento', 2)).toEqual({
        completed: 1,
        target: 2,
        ratio: 0.5,
        isDone: false,
      });
    });

    it('handles logs belonging only to other exercises', () => {
      const logs = [makeLog('1', 'Supino'), makeLog('2', 'Crucifixo')];
      expect(computeExerciseProgress(logs, 'Desenvolvimento', 3)).toEqual({
        completed: 0,
        target: 3,
        ratio: 0,
        isDone: false,
      });
    });

    it('verifies exact x-1, x, x+1 completion boundaries against target', () => {
      const twoLogs = [makeLog('1', 'Remada'), makeLog('2', 'Remada')];
      const threeLogs = [...twoLogs, makeLog('3', 'Remada')];
      const fourLogs = [...threeLogs, makeLog('4', 'Remada')];

      const below = computeExerciseProgress(twoLogs, 'Remada', 3);
      expect(below.completed).toBe(2);
      expect(below.target).toBe(3);
      expect(below.ratio).toBeCloseTo(2 / 3, 5);
      expect(below.isDone).toBe(false);

      expect(computeExerciseProgress(threeLogs, 'Remada', 3)).toEqual({
        completed: 3,
        target: 3,
        ratio: 1,
        isDone: true,
      });

      expect(computeExerciseProgress(fourLogs, 'Remada', 3)).toEqual({
        completed: 4,
        target: 3,
        ratio: 1,
        isDone: true,
      });
    });
  });

  describe('createFreeWorkoutRoutine branches', () => {
    it('sets created_by when profileId is provided, empty string, or undefined', () => {
      jest.spyOn(Date, 'now').mockReturnValue(1_700_000_000_123);

      const withId = createFreeWorkoutRoutine('bro-77');
      expect(withId.id).toBe('free_1700000000123');
      expect(withId.created_by).toBe('bro-77');

      const withEmpty = createFreeWorkoutRoutine('');
      expect(withEmpty.created_by).toBe('');

      const withoutId = createFreeWorkoutRoutine();
      expect(withoutId.created_by).toBeUndefined();
    });
  });

  describe('generateUuid branches & boundaries', () => {
    const originalCryptoDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'crypto');

    const setGlobalCrypto = (value: unknown) => {
      Object.defineProperty(globalThis, 'crypto', {
        configurable: true,
        writable: true,
        value,
      });
    };

    afterEach(() => {
      if (originalCryptoDescriptor) {
        Object.defineProperty(globalThis, 'crypto', originalCryptoDescriptor);
      } else {
        delete (globalThis as { crypto?: unknown }).crypto;
      }
    });

    it('uses globalThis.crypto.randomUUID with crypto as `this` when available', () => {
      const expectedUuid = '12345678-1234-4123-8123-123456789abc';
      const mockRandomUuid = jest.fn(function (this: unknown) {
        return expectedUuid;
      });
      const mockCrypto = { randomUUID: mockRandomUuid };
      setGlobalCrypto(mockCrypto);

      const mathRandomSpy = jest.spyOn(Math, 'random');

      const result = generateUuid();

      expect(result).toBe(expectedUuid);
      expect(mockRandomUuid).toHaveBeenCalledTimes(1);
      expect(mockRandomUuid.mock.instances[0]).toBe(mockCrypto);
      expect(mathRandomSpy).not.toHaveBeenCalled();
    });

    it('falls back to Math.random when globalThis.crypto is undefined and formats x/y nibbles across 0 and 0.9999 boundaries', () => {
      setGlobalCrypto(undefined);
      const mathRandomSpy = jest.spyOn(Math, 'random');

      mathRandomSpy.mockReturnValue(0);
      const zeroUuid = generateUuid();
      expect(zeroUuid).toBe('00000000-0000-4000-8000-000000000000');
      expect(zeroUuid[14]).toBe('4');
      expect(zeroUuid[19]).toMatch(/^[89ab]$/i);
      expect(zeroUuid).toMatch(UUID_V4_REGEX);

      mathRandomSpy.mockReturnValue(0.9999);
      const maxUuid = generateUuid();
      expect(maxUuid).toBe('ffffffff-ffff-4fff-bfff-ffffffffffff');
      expect(maxUuid[14]).toBe('4');
      expect(maxUuid[19]).toMatch(/^[89ab]$/i);
      expect(maxUuid).toMatch(UUID_V4_REGEX);
    });

    it('falls back to Math.random when crypto.randomUUID is missing or non-callable and covers remaining variant bits 9 and a', () => {
      const mathRandomSpy = jest.spyOn(Math, 'random');

      setGlobalCrypto({});
      mathRandomSpy.mockReturnValue(0.1); // Math.floor(0.1 * 16) = 1 -> y = (1 & 0x3) | 0x8 = 9
      const missingFnUuid = generateUuid();
      expect(missingFnUuid).toBe('11111111-1111-4111-9111-111111111111');
      expect(missingFnUuid[14]).toBe('4');
      expect(missingFnUuid[19]).toBe('9');
      expect(missingFnUuid).toMatch(UUID_V4_REGEX);

      setGlobalCrypto({ randomUUID: 'not-a-function' });
      mathRandomSpy.mockReturnValue(0.15); // Math.floor(0.15 * 16) = 2 -> y = (2 & 0x3) | 0x8 = 10 ('a')
      const nonFnUuid = generateUuid();
      expect(nonFnUuid).toBe('22222222-2222-4222-a222-222222222222');
      expect(nonFnUuid[14]).toBe('4');
      expect(nonFnUuid[19]).toBe('a');
      expect(nonFnUuid).toMatch(UUID_V4_REGEX);
    });
  });

  describe('toSupabaseSessionPayload branches & boundaries', () => {
    const baseSession: WorkoutSession = {
      id: '11111111-1111-4111-8111-111111111111',
      user_id: '22222222-2222-4222-8222-222222222222',
      routine_name: 'Push A',
      status: 'in_progress',
      current_exercise: 'Supino Reto',
      current_set: 1,
      current_weight_kg: 0,
      bro_points_earned: 50,
      started_at: '2026-11-28T10:00:00.000Z',
    };

    it('strips routine_id when defined without mutating the input session', () => {
      const session: WorkoutSession = {
        ...baseSession,
        routine_id: 'routine-123',
        ended_at: '2026-11-28T11:00:00.000Z',
      };

      const payload = toSupabaseSessionPayload(session);

      expect('routine_id' in payload).toBe(false);
      expect(session.routine_id).toBe('routine-123');
      expect(payload).toEqual({
        ...baseSession,
        ended_at: '2026-11-28T11:00:00.000Z',
      });
    });

    it('never includes the routine_id key when routine_id is explicitly undefined', () => {
      const session: WorkoutSession = {
        ...baseSession,
        routine_id: undefined,
      };

      const payload = toSupabaseSessionPayload(session);

      expect('routine_id' in payload).toBe(false);
      expect(Object.keys(payload)).not.toContain('routine_id');
      expect(payload).toEqual(baseSession);
    });

    it('never includes the routine_id key when routine_id is omitted from session', () => {
      const session: WorkoutSession = { ...baseSession };

      const payload = toSupabaseSessionPayload(session);

      expect('routine_id' in payload).toBe(false);
      expect(Object.keys(payload)).not.toContain('routine_id');
      expect(payload).toEqual(baseSession);
    });
  });
});
