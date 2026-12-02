import React, { useState } from 'react';
import { View, ScrollView, Alert } from 'react-native';
import { useWorkout } from '../context/WorkoutContext';
import { useWorkoutFinish } from '../hooks/useWorkoutFinish';
import { useActiveWorkoutSession } from '../hooks/useActiveWorkoutSession';
import { RestTimerBar } from '../components/RestTimerBar';
import { ActiveWorkoutTop } from '../components/ActiveWorkoutTop';
import { ExerciseTabList } from '../components/ExerciseTabList';
import { ActiveExerciseTable } from '../components/ActiveExerciseTable';
import { SetRegisterForm } from '../components/SetRegisterForm';
import { WorkoutFinishModal } from '../components/WorkoutFinishModal';
import { CardioSessionSection } from '../components/CardioSessionSection';
import { CardioService } from '../services/cardioService';
import { AdvancedSetControls } from '../components/AdvancedSetControls';
import { useAdvancedSetLogging } from '../hooks/useAdvancedSetLogging';
import { computeExerciseProgress, parseDecimalInput, resolveSessionExercises } from '../utils/workoutFormatters';

interface ActiveWorkoutScreenProps {
  onFinish: () => void;
  onFinishingChange?: (finishing: boolean) => void;
}

export const ActiveWorkoutScreen: React.FC<ActiveWorkoutScreenProps> = ({ onFinish, onFinishingChange }) => {
  const {
    activeSession, currentSetLogs, logSet, finishWorkout,
    cancelWorkout, minimizeWorkout, routines, getLastExerciseLog, cardioLogs, logCardio,
  } = useWorkout();
  const [selectedIndex, setSelectedIndex] = useState(0);

  const exercises = resolveSessionExercises(activeSession, routines);
  const safeIndex = Math.min(selectedIndex, Math.max(0, exercises.length - 1));
  const currentExercise = exercises[safeIndex] || exercises[0];

  const {
    weightKg, setWeightKg, reps, setReps,
    finishModalVisible, setFinishModalVisible,
    earnedPoints, setEarnedPoints, lastHistoryText,
    elapsedText, stepWeight, stepRepsCount,
  } = useActiveWorkoutSession(currentExercise, getLastExerciseLog, activeSession?.started_at);
  const { finishResult, complete: handleCompleteWorkout, confirm: handleConfirmFinish } = useWorkoutFinish({
    finishWorkout, onFinishingChange, onShowSummary: (result) => { setEarnedPoints(result.broPointsEarned); setFinishModalVisible(true); },
    onClose: () => { setFinishModalVisible(false); onFinish(); },
  });
  const advanced = useAdvancedSetLogging({
    exercises, currentIndex: safeIndex, currentSetLogs, logSet, onSelectExercise: setSelectedIndex,
  });

  if (!activeSession && !finishModalVisible) return null;

  const logsForCurrentExercise = currentSetLogs.filter((l) => l.exercise_name === currentExercise.name);
  const workingSetsCount = computeExerciseProgress(currentSetLogs, currentExercise.name, 1).completed;

  const handleAddSet = async () => {
    const w = parseDecimalInput(weightKg);
    const r = parseInt(reps, 10) || 0;
    if (Number.isNaN(w) || w < 0 || r <= 0) {
      Alert.alert('Atenção', 'Insira uma carga e repetições válidas!');
      return;
    }
    const error = await advanced.submitSet(w, r);
    if (error) Alert.alert('Atenção', error);
  };

  return (
    <View className="flex-1 bg-slate-950">
      <ActiveWorkoutTop
        routineName={activeSession?.routine_name || 'Treino'}
        broPointsEarned={activeSession?.bro_points_earned ?? earnedPoints}
        elapsedText={elapsedText} isEmpty={currentSetLogs.length === 0 && !cardioLogs?.length}
        onMinimize={minimizeWorkout}
        onDiscard={cancelWorkout}
        onComplete={handleCompleteWorkout}
      />
      <ScrollView contentContainerStyle={{ paddingBottom: 48 }}>
        <View className="w-full max-w-5xl mx-auto">
          <ExerciseTabList exercises={exercises} activeExerciseIndex={safeIndex} currentSetLogs={currentSetLogs} onSelectExercise={setSelectedIndex} />
          <View className="bg-slate-900 mx-4 rounded-3xl p-4 border border-slate-800 flex-col gap-4">
            <View className="w-full min-w-0">
              <ActiveExerciseTable currentExercise={currentExercise} logsForCurrentExercise={logsForCurrentExercise} lastHistoryText={lastHistoryText} />
            </View>
            <View className="w-full">
              <SetRegisterForm currentExercise={currentExercise} currentSetsCount={workingSetsCount} weightKg={weightKg} reps={reps} onChangeWeight={setWeightKg} onChangeReps={setReps} onStepWeight={stepWeight} onStepReps={stepRepsCount} onAddSet={handleAddSet} onNextExercise={() => setSelectedIndex(safeIndex + 1)} hasNextExercise={safeIndex < exercises.length - 1} extraControls={<AdvancedSetControls {...advanced} weightKg={weightKg} reps={reps} />} />
            </View>
          </View>
          <CardioSessionSection cardioLogs={cardioLogs ?? []} onLogCardio={logCardio} />
        </View>
      </ScrollView>
      <RestTimerBar />
      <WorkoutFinishModal
        visible={finishModalVisible}
        earnedPoints={earnedPoints}
        cardioSummaryText={finishResult?.cardioSummary && CardioService.describeSummary(finishResult.cardioSummary)}
        newAchievements={finishResult?.newAchievements}
        achievementPoints={finishResult?.achievementPoints}
        nextAchievement={finishResult?.nextAchievement}
        onConfirm={handleConfirmFinish}
      />
    </View>
  );
};
