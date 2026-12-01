import { CardioLogEntry, CardioModality, CardioSessionSummary } from '../../../shared/types';
import { CardioLogEntrySchema, CardioMetricFactory, CardioMetricKey } from '../domain/cardio';

export type CardioMetricValues = Partial<Record<CardioMetricKey, string>>;

export interface CardioValidationResult {
  valid: boolean;
  errors: Partial<Record<CardioMetricKey, string>>;
}

const NUMERIC_PATTERN = /^\d+([.,]\d+)?$/;
const round1 = (value: number) => Math.round(value * 10) / 10;

/** Converte texto digitado (aceita vírgula decimal) em número; null se vazio ou inválido. */
export function parseMetric(raw?: string): number | null {
  const trimmed = (raw ?? '').trim();
  if (!NUMERIC_PATTERN.test(trimmed)) return null;
  return parseFloat(trimmed.replace(',', '.'));
}

const formatNumber = (value: number) => String(round1(value)).replace('.', ',');

export const CardioService = {
  /** Ritmo em m:ss por km a partir de distância (km) e tempo (min). */
  formatPace(distanceKm: number, durationMinutes: number): string | null {
    if (!(distanceKm > 0) || !(durationMinutes > 0)) return null;
    const secondsPerKm = Math.round((durationMinutes * 60) / distanceKm);
    const minutes = Math.floor(secondsPerKm / 60);
    const seconds = secondsPerKm % 60;
    return `${minutes}:${String(seconds).padStart(2, '0')}`;
  },

  averageSpeed(distanceKm: number, durationMinutes: number): number | null {
    if (!(distanceKm > 0) || !(durationMinutes > 0)) return null;
    return round1(distanceKm / (durationMinutes / 60));
  },

  validateMetrics(modality: CardioModality, values: CardioMetricValues): CardioValidationResult {
    const errors: CardioValidationResult['errors'] = {};
    for (const field of CardioMetricFactory.create(modality).fields) {
      const raw = (values[field.key] ?? '').trim();
      if (!raw) {
        if (field.required) errors[field.key] = 'Obrigatório';
        continue;
      }
      const parsed = parseMetric(raw);
      const tooLow = parsed !== null && (field.allowZero ? parsed < 0 : parsed <= 0);
      const tooHighIncline = field.key === 'incline_percentage' && parsed !== null && parsed > 40;
      if (parsed === null || tooLow || tooHighIncline) errors[field.key] = 'Valor inválido';
    }
    return { valid: Object.keys(errors).length === 0, errors };
  },

  /** Monta uma entrada validada, derivando pace, velocidade média e distância quando possível. */
  buildEntry(
    modality: CardioModality,
    values: CardioMetricValues,
    meta: { id: string; workoutId: string; createdAt?: string }
  ): CardioLogEntry {
    const { valid, errors } = CardioService.validateMetrics(modality, values);
    if (!valid) throw new Error(`Métricas de cardio inválidas: ${JSON.stringify(errors)}`);

    const definition = CardioMetricFactory.create(modality);
    const metric = (key: CardioMetricKey) =>
      definition.fields.some((f) => f.key === key) ? parseMetric(values[key]) ?? undefined : undefined;

    const duration = metric('duration_minutes') as number;
    let distance = metric('distance_km');
    let speed = metric('avg_speed_kmh');
    if (distance === undefined && speed !== undefined && definition.derivesDistanceFromSpeed) {
      distance = round1((speed * duration) / 60);
    }
    if (speed === undefined && distance !== undefined) {
      speed = CardioService.averageSpeed(distance, duration) ?? undefined;
    }
    const pace = definition.derivesPace && distance ? CardioService.formatPace(distance, duration) : null;

    const entry: CardioLogEntry = {
      id: meta.id,
      workout_id: meta.workoutId,
      modality,
      duration_minutes: duration,
      ...(distance !== undefined ? { distance_km: distance } : {}),
      ...(metric('calories_burned') !== undefined ? { calories_burned: metric('calories_burned') } : {}),
      ...(speed !== undefined ? { avg_speed_kmh: speed } : {}),
      ...(metric('incline_percentage') !== undefined ? { incline_percentage: metric('incline_percentage') } : {}),
      ...(pace ? { pace_min_km: pace } : {}),
      ...(meta.createdAt ? { created_at: meta.createdAt } : {}),
    };
    return CardioLogEntrySchema.parse(entry) as CardioLogEntry;
  },

  summarize(entries: CardioLogEntry[]): CardioSessionSummary | null {
    if (entries.length === 0) return null;
    const sum = (pick: (e: CardioLogEntry) => number | undefined) =>
      round1(entries.reduce((acc, e) => acc + (pick(e) ?? 0), 0));
    return {
      entries: entries.length,
      total_minutes: sum((e) => e.duration_minutes),
      total_distance_km: sum((e) => e.distance_km),
      total_calories: sum((e) => e.calories_burned),
      modalities: Array.from(new Set(entries.map((e) => e.modality))),
    };
  },

  describeEntry(entry: CardioLogEntry): string {
    const parts = [CardioMetricFactory.create(entry.modality).label, `${formatNumber(entry.duration_minutes)} min`];
    if (entry.distance_km !== undefined) parts.push(`${formatNumber(entry.distance_km)} km`);
    if (entry.avg_speed_kmh !== undefined && !entry.pace_min_km) parts.push(`${formatNumber(entry.avg_speed_kmh)} km/h`);
    if (entry.incline_percentage !== undefined) parts.push(`${formatNumber(entry.incline_percentage)}% inclinação`);
    if (entry.pace_min_km) parts.push(`${entry.pace_min_km} min/km`);
    if (entry.calories_burned !== undefined) parts.push(`${formatNumber(entry.calories_burned)} kcal`);
    return parts.join(' · ');
  },

  describeSummary(summary: CardioSessionSummary): string {
    const parts = [`${formatNumber(summary.total_minutes)} min`];
    if (summary.total_distance_km > 0) parts.push(`${formatNumber(summary.total_distance_km)} km`);
    if (summary.total_calories > 0) parts.push(`${formatNumber(summary.total_calories)} kcal`);
    return `Cardio: ${parts.join(' · ')}`;
  },
};
