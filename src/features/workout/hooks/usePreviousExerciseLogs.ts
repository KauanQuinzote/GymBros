import { useEffect, useState } from 'react';
import { WorkoutSetLog } from '../../../shared/types';
import { LocalStorageService } from '../../../shared/services/storage';

/** Séries de trabalho do último treino com este exercício (coluna "Anterior"). */
export const usePreviousExerciseLogs = (exerciseName: string, currentSessionId?: string) => {
  const [logs, setLogs] = useState<WorkoutSetLog[]>([]);
  useEffect(() => {
    let alive = true;
    Promise.resolve(LocalStorageService.getPreviousExerciseLogs?.(exerciseName, currentSessionId))
      .then((result) => alive && setLogs(result ?? []))
      .catch(() => alive && setLogs([]));
    return () => {
      alive = false;
    };
  }, [exerciseName, currentSessionId]);
  return logs;
};
