import { useCallback, useEffect, useMemo, useState } from 'react';
import { DropsetSubset, ExerciseDefinition, SetType, WorkoutSetLog } from '../../../shared/types';
import { AdvancedSetOptions, suggestNextDropWeight } from '../domain/setTypes';
import { getBisetRoundState } from '../domain/bisetFlow';
import type { DropDraft } from '../components/DropsetSubsetsEditor';
import type { BisetPartnerOption } from '../components/AddSetTypeSelectorModal';
import { formatDecimalInput, parseDecimalInput } from '../utils/workoutFormatters';

type LogSetFn = (name: string, weightKg: number, reps: number, options?: AdvancedSetOptions) => Promise<void>;

interface UseAdvancedSetLoggingArgs {
  exercises: ExerciseDefinition[];
  currentIndex: number;
  currentSetLogs: WorkoutSetLog[];
  logSet: LogSetFn;
  onSelectExercise: (index: number) => void;
}

export const DROPSET_INVALID_MESSAGE = 'Adicione ao menos um drop com carga e repetições válidas.';

function parseDrops(drops: DropDraft[]): DropsetSubset[] | null {
  const parsed = drops.map((d) => ({ weight_kg: parseDecimalInput(d.weight), reps: parseInt(d.reps, 10) }));
  const valid = parsed.every((d) => Number.isFinite(d.weight_kg) && d.weight_kg >= 0 && d.reps > 0);
  return valid && parsed.length > 0 ? parsed : null;
}

/** Estado e regras de registro de séries avançadas (Aquecimento, Feeder, Drop-set, Bi-set). */
export const useAdvancedSetLogging = ({
  exercises, currentIndex, currentSetLogs, logSet, onSelectExercise,
}: UseAdvancedSetLoggingArgs) => {
  const [typeByIndex, setTypeByIndex] = useState<Record<number, SetType>>({});
  const [pairs, setPairs] = useState<Record<number, number>>({});
  const [drops, setDrops] = useState<DropDraft[]>([]);
  const [selectorVisible, setSelectorVisible] = useState(false);

  const current = exercises[currentIndex];
  const setType: SetType = typeByIndex[currentIndex] ?? 'normal';
  const partnerIndex = setType === 'biset' ? pairs[currentIndex] : undefined;
  const partner = partnerIndex !== undefined ? exercises[partnerIndex] : undefined;

  useEffect(() => setDrops([]), [currentIndex]);

  const partnerOptions: BisetPartnerOption[] = useMemo(
    () => exercises.map((ex, index) => ({ index, name: ex.name })).filter((o) => o.index !== currentIndex),
    [exercises, currentIndex]
  );

  const selectType = useCallback((nextType: SetType, nextPartner?: number) => {
    setSelectorVisible(false);
    const nextTypes = { ...typeByIndex };
    const nextPairs = { ...pairs };
    const unpair = (idx: number) => {
      const other = nextPairs[idx];
      if (other === undefined) return;
      delete nextPairs[idx];
      delete nextPairs[other];
      if (nextTypes[other] === 'biset') nextTypes[other] = 'normal';
    };
    unpair(currentIndex);
    nextTypes[currentIndex] = nextType;
    if (nextType === 'biset' && nextPartner !== undefined) {
      unpair(nextPartner);
      nextPairs[currentIndex] = nextPartner;
      nextPairs[nextPartner] = currentIndex;
      nextTypes[nextPartner] = 'biset';
    }
    setTypeByIndex(nextTypes);
    setPairs(nextPairs);
    if (nextType !== 'dropset') setDrops([]);
  }, [typeByIndex, pairs, currentIndex]);

  const addDrop = useCallback((mainWeight: string, mainReps: string) => {
    setDrops((prev) => {
      const base = parseDecimalInput(prev.length ? prev[prev.length - 1].weight : mainWeight);
      const reps = prev.length ? prev[prev.length - 1].reps : mainReps;
      return [...prev, { weight: formatDecimalInput(suggestNextDropWeight(base)), reps }];
    });
  }, []);

  const changeDrop = useCallback((index: number, drop: DropDraft) => {
    setDrops((prev) => prev.map((d, i) => (i === index ? drop : d)));
  }, []);

  const removeDrop = useCallback((index: number) => {
    setDrops((prev) => prev.filter((_, i) => i !== index));
  }, []);

  /** Registra a série conforme o tipo selecionado. Retorna uma mensagem de erro ou null. */
  const submitSet = async (weightKg: number, reps: number): Promise<string | null> => {
    if (!current) return null;
    if (setType === 'dropset') {
      const subsets = parseDrops(drops);
      if (!subsets) return DROPSET_INVALID_MESSAGE;
      await logSet(current.name, weightKg, reps, { setType, dropsetSubsets: subsets });
      setDrops([]);
      return null;
    }
    if (setType === 'biset' && partner && partnerIndex !== undefined) {
      const { isFirstHalf } = getBisetRoundState(currentSetLogs, current.name, partner.name);
      await logSet(current.name, weightKg, reps, {
        setType, bisetLinkedExercise: partner.name, skipRestTimer: isFirstHalf,
      });
      onSelectExercise(partnerIndex);
      return null;
    }
    if (setType === 'normal' || setType === 'biset') {
      await logSet(current.name, weightKg, reps);
      return null;
    }
    await logSet(current.name, weightKg, reps, { setType });
    return null;
  };

  return {
    setType, partnerName: partner?.name, partnerOptions, drops,
    selectorVisible, openSelector: () => setSelectorVisible(true), closeSelector: () => setSelectorVisible(false),
    selectType, addDrop, changeDrop, removeDrop, submitSet,
  };
};
