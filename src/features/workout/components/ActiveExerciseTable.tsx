import React from 'react';
import { View } from 'react-native';
import { Text } from '../../../shared/components/ui';
import { Dumbbell } from 'lucide-react-native';
import { ExerciseDefinition, WorkoutSetLog } from '../../../shared/types';
import { computeExerciseProgress } from '../utils/workoutFormatters';
import { SetRowItem } from './SetRowItem';
import { usePreviousExerciseLogs } from '../hooks/usePreviousExerciseLogs';

interface ActiveExerciseTableProps {
  currentExercise: ExerciseDefinition;
  logsForCurrentExercise: WorkoutSetLog[];
  lastHistoryText: string | null;
}

export const ActiveExerciseTable: React.FC<ActiveExerciseTableProps> = ({
  currentExercise,
  logsForCurrentExercise,
  lastHistoryText,
}) => {
  const previousLogs = usePreviousExerciseLogs(currentExercise.name, logsForCurrentExercise[0]?.session_id);
  const workingLogs = logsForCurrentExercise.filter((l) => l.set_type !== 'warmup' && l.set_type !== 'feeder');
  const previousFor = (log: WorkoutSetLog) => {
    const idx = workingLogs.indexOf(log);
    return idx >= 0 ? previousLogs[idx] ?? null : null;
  };
  const { completed, target, ratio, isDone } = computeExerciseProgress(
    logsForCurrentExercise,
    currentExercise.name,
    currentExercise.defaultSets || 4
  );

  return (
    <View className="mb-4 lg:mb-0">
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-row items-center gap-2 flex-1 min-w-0">
          <Dumbbell className="text-blue-500" size={20} />
          <Text className="text-slate-50 text-lg font-bold flex-1 min-w-0" numberOfLines={1}>
            {currentExercise.name}
          </Text>
        </View>
        <Text className={`text-base font-num tabular-nums ${isDone ? 'text-emerald-400' : 'text-blue-500'}`}>
          {completed}/{target} séries
        </Text>
      </View>

      <View className="h-2 rounded-full bg-slate-800 overflow-hidden my-2">
        <View
          className={`h-2 rounded-full ${isDone ? 'bg-emerald-500' : 'bg-blue-500'}`}
          style={{ width: `${Math.round(ratio * 100)}%` }}
        />
      </View>

      <Text className="text-slate-400 text-xs mb-2 tabular-nums">
        Alvo: {currentExercise.targetMuscle} · Meta: {currentExercise.defaultSets} × {currentExercise.defaultReps} reps
      </Text>

      {lastHistoryText && (
        <Text className="text-blue-500 text-xs font-semibold mb-4 bg-blue-500/10 self-start max-w-full px-2 py-1 rounded-lg tabular-nums">
          {lastHistoryText}
        </Text>
      )}

      <View className="bg-slate-950 rounded-2xl p-4 border border-slate-800">
        <View className="flex-row justify-between pb-2 border-b border-slate-800">
          {['Série', 'Anterior', 'Kg', 'Reps', 'Status'].map((label) => (
            <Text key={label} className="text-slate-400 text-[11px] font-semibold uppercase tracking-widest flex-1 text-center">
              {label}
            </Text>
          ))}
        </View>

        {logsForCurrentExercise.map((log) => (
          <SetRowItem key={log.id} log={log} previous={previousFor(log)} />
        ))}

        {logsForCurrentExercise.length === 0 && (
          <Text className="text-slate-400 text-center py-4 text-xs">
            Nenhuma série registrada ainda neste exercício.
          </Text>
        )}
      </View>
    </View>
  );
};
