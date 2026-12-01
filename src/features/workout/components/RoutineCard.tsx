import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Text } from '../../../shared/components/ui';
import { Play, Settings2 } from 'lucide-react-native';
import { WorkoutRoutine } from '../../../shared/types';
import { getRoutineSummary } from '../utils/workoutFormatters';

interface RoutineCardProps {
  routine: WorkoutRoutine;
  onManage: () => void;
  onStartWorkout: () => void;
}

export const RoutineCard: React.FC<RoutineCardProps> = ({
  routine,
  onManage,
  onStartWorkout,
}) => {
  const { exerciseCount, totalSets } = getRoutineSummary(routine);
  const preview = routine.exercises.slice(0, 3);
  const remaining = Math.max(0, routine.exercises.length - 3);

  return (
    <View className="bg-slate-900 rounded-[20px] p-4 border border-slate-800 gap-3.5">
      <View className="gap-1">
        <Text className="text-slate-50 text-[19px] leading-6 font-bold tracking-tight" numberOfLines={1}>
          {routine.title}
        </Text>
        <View className="flex-row flex-wrap items-center">
          <Text className="text-slate-400 text-[13px]" numberOfLines={1}>{routine.target_muscle}</Text>
          <Text className="text-slate-600 text-[13px]"> · </Text>
          <Text className="text-slate-400 text-[13px]">{exerciseCount} exercícios · {totalSets} séries</Text>
        </View>
      </View>

      <View className="gap-2 py-3 border-t border-b border-slate-800">
        {preview.length === 0 ? (
          <Text className="text-slate-500 text-[13px]">Nenhum exercício adicionado</Text>
        ) : (
          preview.map((ex, idx) => (
            <View key={ex.id || idx} className="flex-row items-center justify-between gap-2">
              <Text className="text-slate-300 text-sm flex-1 min-w-0" numberOfLines={1}>
                {ex.name}
              </Text>
              <Text className="text-slate-400 text-base font-num tabular-nums" style={{ fontVariant: ['tabular-nums'] }}>
                {ex.defaultSets} × {ex.defaultReps}
              </Text>
            </View>
          ))
        )}
        {remaining > 0 && (
          <Text className="text-slate-500 text-[13px]">
            + {remaining} {remaining === 1 ? 'exercício' : 'exercícios'}
          </Text>
        )}
      </View>

      <View className="flex-row items-center gap-3">
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Gerenciar ficha"
          className="flex-row items-center gap-1.5 min-h-[44px] pr-2"
          onPress={onManage}
          activeOpacity={0.8}
        >
          <Settings2 className="text-slate-400" size={15} />
          <Text className="text-slate-400 text-[13px] font-semibold">Gerenciar</Text>
        </TouchableOpacity>
        <View className="flex-1" />
        <TouchableOpacity
          accessibilityRole="button"
          className="bg-blue-600 rounded-2xl min-h-[44px] flex-row items-center justify-center gap-2 px-4"
          onPress={onStartWorkout}
          activeOpacity={0.85}
        >
          <Play className="text-white" size={14} fill="currentColor" />
          <Text className="text-white font-semibold text-[15px]">Iniciar treino</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};
