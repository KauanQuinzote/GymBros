import { SetType, WorkoutSetLog } from '../../../shared/types';

/**
 * Strategy Pattern: cada `set_type` define como a série contribui para volume,
 * 1RM estimado, contagem de séries de trabalho e elegibilidade a PR.
 */
export interface SetVolumeStrategy {
  volume(log: WorkoutSetLog): number;
  oneRepMax(log: WorkoutSetLog): number | null;
  countsAsWorkingSet: boolean;
}

const round1 = (value: number) => Math.round(value * 10) / 10;

/** Fórmula de Epley; 1 repetição retorna a própria carga. */
export function epleyOneRepMax(weightKg: number, reps: number): number {
  if (reps <= 1) return weightKg;
  return round1(weightKg * (1 + reps / 30));
}

const workingSetStrategy: SetVolumeStrategy = {
  volume: (log) => log.weight_kg * log.reps,
  oneRepMax: (log) => epleyOneRepMax(log.weight_kg, log.reps),
  countsAsWorkingSet: true,
};

const preparatorySetStrategy: SetVolumeStrategy = {
  volume: () => 0,
  oneRepMax: () => null,
  countsAsWorkingSet: false,
};

const dropsetStrategy: SetVolumeStrategy = {
  volume: (log) =>
    log.weight_kg * log.reps +
    (log.dropset_subsets ?? []).reduce((sum, drop) => sum + drop.weight_kg * drop.reps, 0),
  // Drops acontecem sob fadiga: apenas o top set representa força máxima.
  oneRepMax: (log) => epleyOneRepMax(log.weight_kg, log.reps),
  countsAsWorkingSet: true,
};

export const SET_VOLUME_STRATEGIES: Record<SetType, SetVolumeStrategy> = {
  normal: workingSetStrategy,
  biset: workingSetStrategy,
  warmup: preparatorySetStrategy,
  feeder: preparatorySetStrategy,
  dropset: dropsetStrategy,
};

const strategyFor = (setType?: SetType): SetVolumeStrategy =>
  SET_VOLUME_STRATEGIES[setType ?? 'normal'] ?? workingSetStrategy;

export const WorkoutCalculatorService = {
  getStrategy: strategyFor,

  isWorkingSet(setType?: SetType): boolean {
    return strategyFor(setType).countsAsWorkingSet;
  },

  isPrEligible(setType?: SetType): boolean {
    return strategyFor(setType).countsAsWorkingSet;
  },

  setVolume(log: WorkoutSetLog): number {
    return strategyFor(log.set_type).volume(log);
  },

  totalEffectiveVolume(logs: WorkoutSetLog[]): number {
    return round1(logs.reduce((sum, log) => sum + strategyFor(log.set_type).volume(log), 0));
  },

  estimateOneRepMax(log: WorkoutSetLog): number | null {
    return strategyFor(log.set_type).oneRepMax(log);
  },

  bestOneRepMax(logs: WorkoutSetLog[]): number | null {
    return logs.reduce<number | null>((best, log) => {
      const estimate = strategyFor(log.set_type).oneRepMax(log);
      if (estimate === null) return best;
      return best === null || estimate > best ? estimate : best;
    }, null);
  },
};
