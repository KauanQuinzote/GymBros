import { useMemo, useState } from 'react';
import { Alert } from 'react-native';
import { useAuth } from '../../auth';
import { useWorkout } from '../context/WorkoutContext';
import { WorkoutRoutine } from '../../../shared/types';
import { createFreeWorkoutRoutine, getRoutineSummary } from '../utils/workoutFormatters';

export function useWorkoutsHub(onStartWorkout?: () => void) {
  const { activeProfile } = useAuth();
  const workout = useWorkout();
  const {
    routines,
    activeSession,
    partnerActiveSession,
    isSessionMinimized,
    resumeWorkout,
    startWorkout,
    addRoutine,
    updateRoutine,
    deleteRoutine,
    addExerciseToRoutine,
    updateExerciseInRoutine,
    removeExerciseFromRoutine,
  } = workout;

  const [createRoutineVisible, setCreateRoutineVisible] = useState(false);
  const [createExerciseVisible, setCreateExerciseVisible] = useState(false);
  const [selectedRoutineId, setSelectedRoutineId] = useState<string | null>(null);

  const [newTitle, setNewTitle] = useState('');
  const [newTarget, setNewTarget] = useState('');
  const [exName, setExName] = useState('');
  const [exSets, setExSets] = useState('4');
  const [exReps, setExReps] = useState('10');

  const selectedRoutine = useMemo(
    () => routines.find((r) => r.id === selectedRoutineId) ?? null,
    [routines, selectedRoutineId]
  );

  const totalSetsCount = useMemo(
    () => routines.reduce((sum, r) => sum + getRoutineSummary(r).totalSets, 0),
    [routines]
  );

  const handleStartFreeWorkout = async () => {
    const freeRoutine = createFreeWorkoutRoutine(activeProfile?.id);
    await startWorkout(freeRoutine);
    onStartWorkout?.();
  };

  const handleStartRoutine = async (routine: WorkoutRoutine) => {
    await startWorkout(routine);
    onStartWorkout?.();
  };

  const handleResumeWorkout = () => {
    resumeWorkout();
    onStartWorkout?.();
  };

  const handleCreateRoutine = async () => {
    if (!newTitle.trim() || !newTarget.trim()) {
      Alert.alert('Campos Obrigatórios', 'Informe o nome da ficha e o grupo muscular.');
      return;
    }
    await addRoutine(newTitle.trim(), newTarget.trim());
    setNewTitle('');
    setNewTarget('');
    setCreateRoutineVisible(false);
  };

  const handleAddExercise = async () => {
    if (!selectedRoutine) return;
    if (!exName.trim()) {
      Alert.alert('Campo Obrigatório', 'Informe o nome do exercício.');
      return;
    }
    const setsNum = Math.max(1, parseInt(exSets, 10) || 4);
    const repsNum = Math.max(1, parseInt(exReps, 10) || 10);
    await addExerciseToRoutine(
      selectedRoutine.id,
      exName.trim(),
      setsNum,
      repsNum,
      selectedRoutine.target_muscle
    );
    setExName('');
    setExSets('4');
    setExReps('10');
    setCreateExerciseVisible(false);
  };

  const handleDeleteRoutine = async (id: string) => {
    await deleteRoutine(id);
    setSelectedRoutineId(null);
  };

  return {
    routines,
    activeSession,
    partnerActiveSession,
    isSessionMinimized,
    totalSetsCount,
    selectedRoutine,
    setSelectedRoutineId,
    createRoutineVisible,
    setCreateRoutineVisible,
    createExerciseVisible,
    setCreateExerciseVisible,
    newTitle,
    setNewTitle,
    newTarget,
    setNewTarget,
    exName,
    setExName,
    exSets,
    setExSets,
    exReps,
    setExReps,
    handleStartFreeWorkout,
    handleStartRoutine,
    handleResumeWorkout,
    handleCreateRoutine,
    handleAddExercise,
    handleDeleteRoutine,
    updateRoutine,
    updateExerciseInRoutine,
    removeExerciseFromRoutine,
  };
}
