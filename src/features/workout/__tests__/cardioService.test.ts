import { CardioLogEntry } from '../../../shared/types';
import { CardioMetricFactory, CardioLogEntrySchema, CardioModalitySchema } from '../domain/cardio';
import { CardioService } from '../services/cardioService';

describe('CardioMetricFactory', () => {
  it('supports the five cardio modalities', () => {
    expect(CardioModalitySchema.options).toEqual(['treadmill', 'bike', 'stairmaster', 'outdoor_run', 'elliptical']);
    expect(CardioMetricFactory.all().map((d) => d.label)).toEqual([
      'Esteira',
      'Bicicleta Ergométrica',
      'Simulador de Escada',
      'Corrida Externa',
      'Elíptico',
    ]);
  });

  it('builds speed + incline fields for the treadmill', () => {
    const fields = CardioMetricFactory.create('treadmill').fields;
    const required = fields.filter((f) => f.required).map((f) => f.key);

    expect(required).toEqual(['duration_minutes', 'avg_speed_kmh', 'incline_percentage']);
  });

  it('builds distance (km) for the outdoor run and derives the pace', () => {
    const definition = CardioMetricFactory.create('outdoor_run');

    expect(definition.fields.filter((f) => f.required).map((f) => f.key)).toEqual(['duration_minutes', 'distance_km']);
    expect(definition.derivesPace).toBe(true);
    expect(definition.fields.some((f) => f.key === 'incline_percentage')).toBe(false);
  });

  it('only asks duration and calories on the stairmaster', () => {
    expect(CardioMetricFactory.create('stairmaster').fields.map((f) => f.key)).toEqual([
      'duration_minutes',
      'calories_burned',
    ]);
  });
});

describe('CardioService', () => {
  describe('formatPace', () => {
    it('should format outdoor run pace correctly given distance and time', () => {
      expect(CardioService.formatPace(5, 27.5)).toBe('5:30');
      expect(CardioService.formatPace(10, 50)).toBe('5:00');
      expect(CardioService.formatPace(3, 20)).toBe('6:40');
    });

    it('carries rounded seconds into the next minute', () => {
      expect(CardioService.formatPace(1, 5.999)).toBe('6:00');
    });

    it('returns null for zero or invalid distance/time', () => {
      expect(CardioService.formatPace(0, 30)).toBeNull();
      expect(CardioService.formatPace(5, 0)).toBeNull();
      expect(CardioService.formatPace(Number.NaN, 30)).toBeNull();
    });
  });

  describe('validateMetrics', () => {
    it('should validate required metrics for treadmill modality', () => {
      const result = CardioService.validateMetrics('treadmill', { duration_minutes: '30' });

      expect(result.valid).toBe(false);
      expect(result.errors).toEqual({
        avg_speed_kmh: 'Obrigatório',
        incline_percentage: 'Obrigatório',
      });
    });

    it('accepts a complete treadmill entry (incline 0 is a valid value)', () => {
      expect(
        CardioService.validateMetrics('treadmill', {
          duration_minutes: '30',
          avg_speed_kmh: '9,5',
          incline_percentage: '0',
        })
      ).toEqual({ valid: true, errors: {} });
    });

    it('rejects non-numeric, negative and zero-duration values', () => {
      const result = CardioService.validateMetrics('bike', {
        duration_minutes: '0',
        distance_km: '-2',
        calories_burned: 'abc',
      });

      expect(result.errors).toEqual({
        duration_minutes: 'Valor inválido',
        distance_km: 'Valor inválido',
        calories_burned: 'Valor inválido',
      });
    });
  });

  describe('buildEntry', () => {
    it('derives pace and average speed for an outdoor run', () => {
      const entry = CardioService.buildEntry(
        'outdoor_run',
        { duration_minutes: '27.5', distance_km: '5' },
        { id: 'c-1', workoutId: 'w-1', createdAt: '2026-11-29T10:00:00.000Z' }
      );

      expect(entry).toEqual({
        id: 'c-1',
        workout_id: 'w-1',
        modality: 'outdoor_run',
        duration_minutes: 27.5,
        distance_km: 5,
        avg_speed_kmh: 10.9,
        pace_min_km: '5:30',
        created_at: '2026-11-29T10:00:00.000Z',
      });
      expect(CardioLogEntrySchema.safeParse(entry).success).toBe(true);
    });

    it('derives the treadmill distance from speed and duration when omitted', () => {
      const entry = CardioService.buildEntry(
        'treadmill',
        { duration_minutes: '30', avg_speed_kmh: '10', incline_percentage: '5' },
        { id: 'c-2', workoutId: 'w-1', createdAt: '2026-11-29T10:00:00.000Z' }
      );

      expect(entry).toEqual(
        expect.objectContaining({ distance_km: 5, avg_speed_kmh: 10, incline_percentage: 5 })
      );
      expect(entry.pace_min_km).toBeUndefined();
    });

    it('throws when the metrics are invalid for the modality', () => {
      expect(() =>
        CardioService.buildEntry('treadmill', { duration_minutes: '30' }, { id: 'c', workoutId: 'w' })
      ).toThrow();
    });
  });

  const entries: CardioLogEntry[] = [
    { id: '1', workout_id: 'w', modality: 'treadmill', duration_minutes: 20, avg_speed_kmh: 9, incline_percentage: 4, distance_km: 3, calories_burned: 200 },
    { id: '2', workout_id: 'w', modality: 'outdoor_run', duration_minutes: 25, distance_km: 5, pace_min_km: '5:00' },
  ];

  it('summarizes the cardio of a workout', () => {
    expect(CardioService.summarize(entries)).toEqual({
      entries: 2,
      total_minutes: 45,
      total_distance_km: 8,
      total_calories: 200,
      modalities: ['treadmill', 'outdoor_run'],
    });
    expect(CardioService.summarize([])).toBeNull();
  });

  it('describes entries and summaries in plain text', () => {
    expect(CardioService.describeEntry(entries[0])).toBe('Esteira · 20 min · 3 km · 9 km/h · 4% inclinação · 200 kcal');
    expect(CardioService.describeEntry(entries[1])).toBe('Corrida Externa · 25 min · 5 km · 5:00 min/km');
    expect(CardioService.describeSummary(CardioService.summarize(entries)!)).toBe('Cardio: 45 min · 8 km · 200 kcal');
  });
});
