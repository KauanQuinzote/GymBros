import { z } from 'zod';
import { CARDIO_MODALITIES, CardioModality } from '../../../shared/types';

export const CardioModalitySchema = z.enum(CARDIO_MODALITIES);

export const CardioLogEntrySchema = z.object({
  id: z.string().min(1),
  workout_id: z.string().min(1),
  modality: CardioModalitySchema,
  duration_minutes: z.number().positive(),
  distance_km: z.number().nonnegative().optional(),
  calories_burned: z.number().nonnegative().optional(),
  avg_speed_kmh: z.number().positive().optional(),
  incline_percentage: z.number().min(0).max(40).optional(),
  pace_min_km: z.string().regex(/^\d+:[0-5]\d$/).optional(),
  created_at: z.string().optional(),
});

export type CardioMetricKey =
  | 'duration_minutes'
  | 'distance_km'
  | 'avg_speed_kmh'
  | 'incline_percentage'
  | 'calories_burned';

export interface CardioMetricField {
  key: CardioMetricKey;
  label: string;
  unit: string;
  required: boolean;
  /** Valor zero é aceito (ex.: inclinação 0%). */
  allowZero: boolean;
}

export type CardioIconName = 'Activity' | 'Bike' | 'TrendingUp' | 'Footprints' | 'Timer';

export interface CardioModalityDefinition {
  modality: CardioModality;
  label: string;
  iconName: CardioIconName;
  fields: CardioMetricField[];
  /** Calcula o ritmo (pace) a partir de distância e tempo. */
  derivesPace: boolean;
  /** Calcula a distância a partir de velocidade e tempo quando omitida. */
  derivesDistanceFromSpeed: boolean;
}

const FIELD_CATALOG: Record<CardioMetricKey, Omit<CardioMetricField, 'required'>> = {
  duration_minutes: { key: 'duration_minutes', label: 'Tempo', unit: 'min', allowZero: false },
  distance_km: { key: 'distance_km', label: 'Distância', unit: 'km', allowZero: true },
  avg_speed_kmh: { key: 'avg_speed_kmh', label: 'Velocidade', unit: 'km/h', allowZero: false },
  incline_percentage: { key: 'incline_percentage', label: 'Inclinação', unit: '%', allowZero: true },
  calories_burned: { key: 'calories_burned', label: 'Calorias', unit: 'kcal', allowZero: true },
};

const field = (key: CardioMetricKey, required = false): CardioMetricField => ({ ...FIELD_CATALOG[key], required });

type Blueprint = Omit<CardioModalityDefinition, 'modality'>;

const BLUEPRINTS: Record<CardioModality, Blueprint> = {
  treadmill: {
    label: 'Esteira',
    iconName: 'Activity',
    fields: [field('duration_minutes', true), field('avg_speed_kmh', true), field('incline_percentage', true), field('distance_km'), field('calories_burned')],
    derivesPace: false,
    derivesDistanceFromSpeed: true,
  },
  bike: {
    label: 'Bicicleta Ergométrica',
    iconName: 'Bike',
    fields: [field('duration_minutes', true), field('distance_km'), field('avg_speed_kmh'), field('calories_burned')],
    derivesPace: false,
    derivesDistanceFromSpeed: false,
  },
  stairmaster: {
    label: 'Simulador de Escada',
    iconName: 'TrendingUp',
    fields: [field('duration_minutes', true), field('calories_burned')],
    derivesPace: false,
    derivesDistanceFromSpeed: false,
  },
  outdoor_run: {
    label: 'Corrida Externa',
    iconName: 'Footprints',
    fields: [field('duration_minutes', true), field('distance_km', true), field('calories_burned')],
    derivesPace: true,
    derivesDistanceFromSpeed: false,
  },
  elliptical: {
    label: 'Elíptico',
    iconName: 'Timer',
    fields: [field('duration_minutes', true), field('distance_km'), field('calories_burned')],
    derivesPace: false,
    derivesDistanceFromSpeed: false,
  },
};

/** Factory Pattern: instancia os campos dinâmicos de métricas por modalidade de cardio. */
export const CardioMetricFactory = {
  create(modality: CardioModality): CardioModalityDefinition {
    const blueprint = BLUEPRINTS[modality];
    return { modality, ...blueprint, fields: blueprint.fields.map((f) => ({ ...f })) };
  },
  all(): CardioModalityDefinition[] {
    return CARDIO_MODALITIES.map((m) => CardioMetricFactory.create(m));
  },
};
