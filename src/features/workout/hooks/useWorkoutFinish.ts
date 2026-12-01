import { useEffect, useRef, useState } from 'react';
import { CelebrationGate } from '../../gamification';
import { FinishWorkoutResult } from '../context/WorkoutContext';

interface UseWorkoutFinishArgs {
  finishWorkout: () => Promise<FinishWorkoutResult>;
  onShowSummary: (result: FinishWorkoutResult) => void;
  onClose: () => void;
}

/**
 * Conclusão do treino: segura a celebração de conquistas enquanto o resumo do treino está aberto
 * e libera ao fechar (ou se a tela sair), para a celebração aparecer logo depois.
 */
export const useWorkoutFinish = ({ finishWorkout, onShowSummary, onClose }: UseWorkoutFinishArgs) => {
  const [finishResult, setFinishResult] = useState<FinishWorkoutResult | null>(null);
  const release = useRef<(() => void) | null>(null);
  useEffect(() => () => release.current?.(), []);

  const complete = async () => {
    release.current?.();
    release.current = CelebrationGate.hold();
    try {
      const result = await finishWorkout();
      setFinishResult(result);
      onShowSummary(result);
    } catch (error) {
      release.current();
      throw error;
    }
  };

  const confirm = () => {
    release.current?.();
    onClose();
  };

  return { finishResult, complete, confirm };
};
