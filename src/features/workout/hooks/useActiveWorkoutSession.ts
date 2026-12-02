import { useState, useEffect, useCallback, useRef } from 'react';
import { formatWeight } from '../../../shared/utils/numberFormat';
import { ExerciseDefinition, WorkoutSetLog } from '../../../shared/types';
import { formatDecimalInput, formatDuration, stepReps, stepWeightKg } from '../utils/workoutFormatters';

export const useActiveWorkoutSession = (
  currentExercise: ExerciseDefinition | undefined,
  getLastExerciseLog: (name: string) => Promise<WorkoutSetLog | null>,
  startedAt?: string
) => {
  const [weightKg, setWeightKg] = useState('20');
  const [reps, setReps] = useState('10');
  const [activeExerciseIndex, setActiveExerciseIndex] = useState(0);
  const [finishModalVisible, setFinishModalVisible] = useState(false);
  const [earnedPoints, setEarnedPoints] = useState(0);
  const [lastHistoryText, setLastHistoryText] = useState<string | null>(null);
  const [elapsedText, setElapsedText] = useState(() =>
    startedAt ? formatDuration(startedAt) : '00:00'
  );

  useEffect(() => {
    if (!startedAt) {
      setElapsedText('00:00');
      return;
    }
    setElapsedText(formatDuration(startedAt));
    const timer = setInterval(() => {
      setElapsedText(formatDuration(startedAt));
    }, 1000);
    return () => clearInterval(timer);
  }, [startedAt]);

  // Lido por ref: a função pode mudar de identidade a cada render do contexto (ex.: timer de
  // descanso), e isso não pode recarregar o último treino por cima do que o bro está digitando.
  const getLastExerciseLogRef = useRef(getLastExerciseLog);
  getLastExerciseLogRef.current = getLastExerciseLog;

  // Preenche carga e reps só quando o exercício muda.
  useEffect(() => {
    let isMounted = true;
    const fetchHistory = async () => {
      if (!currentExercise) return;
      const lastLog = await getLastExerciseLogRef.current(currentExercise.name);
      if (!isMounted) return;

      if (lastLog) {
        setWeightKg(formatDecimalInput(lastLog.weight_kg));
        setReps(String(lastLog.reps));
        setLastHistoryText(`Último treino: ${formatWeight(lastLog.weight_kg)} kg × ${lastLog.reps} reps`);
      } else {
        setWeightKg('20');
        setReps(String(currentExercise.defaultReps || 10));
        setLastHistoryText(`Padrão da Ficha: ${currentExercise.defaultReps || 10} reps`);
      }
    };

    fetchHistory();
    return () => {
      isMounted = false;
    };
  }, [activeExerciseIndex, currentExercise?.name, currentExercise?.defaultReps]);

  const stepWeight = useCallback((delta: number) => {
    setWeightKg((prev) => stepWeightKg(prev, delta));
  }, []);

  const stepRepsCount = useCallback((delta: number) => {
    setReps((prev) => stepReps(prev, delta));
  }, []);

  return {
    weightKg,
    setWeightKg,
    reps,
    setReps,
    activeExerciseIndex,
    setActiveExerciseIndex,
    finishModalVisible,
    setFinishModalVisible,
    earnedPoints,
    setEarnedPoints,
    lastHistoryText,
    elapsedText,
    stepWeight,
    stepRepsCount,
  };
};
