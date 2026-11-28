import React from 'react';
import { View, Text } from 'react-native';
import { Dumbbell, CheckCircle2 } from 'lucide-react-native';
import { ExerciseDefinition, WorkoutSetLog } from '../../../shared/types';
import { computeExerciseProgress } from '../utils/workoutFormatters';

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
        <Text className={`text-xs font-bold tabular-nums ${isDone ? 'text-emerald-400' : 'text-blue-500'}`}>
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
          <Text className="text-slate-400 text-xs font-semibold flex-1 text-center">Série</Text>
          <Text className="text-slate-400 text-xs font-semibold flex-1 text-center">Carga</Text>
          <Text className="text-slate-400 text-xs font-semibold flex-1 text-center">Reps</Text>
          <Text className="text-slate-400 text-xs font-semibold flex-1 text-center">Status</Text>
        </View>

        {logsForCurrentExercise.map((log) => (
          <View key={log.id} className="flex-row justify-between items-center py-2 border-b border-slate-800">
            <Text className="text-blue-500 text-sm font-bold flex-1 text-center tabular-nums">#{log.set_number}</Text>
            <Text className="text-slate-50 text-sm font-medium flex-1 text-center tabular-nums">{log.weight_kg} kg</Text>
            <Text className="text-slate-50 text-sm font-medium flex-1 text-center tabular-nums">{log.reps} reps</Text>
            <View className="flex-1 flex-row justify-center items-center gap-1">
              {log.is_pr && <Text className="text-amber-400 text-[10px] font-bold">PR</Text>}
              <CheckCircle2 className="text-emerald-400" size={16} />
            </View>
          </View>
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
