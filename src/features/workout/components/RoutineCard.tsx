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
    <View className="bg-slate-900 rounded-3xl p-4 md:p-6 border border-slate-800 hover:border-slate-700 transition-all duration-300">
      <View className="flex-row items-center justify-between gap-2">
        <View className="bg-blue-500/15 px-3 py-1 rounded-full shrink min-w-0">
          <Text className="text-blue-400 text-xs font-semibold" numberOfLines={1}>{routine.target_muscle}</Text>
        </View>

        <TouchableOpacity
          className="flex-row items-center gap-2 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-xl px-4 min-h-[44px] transition-all duration-300"
          onPress={onManage}
          accessibilityLabel="Gerenciar ficha"
          activeOpacity={0.8}
        >
          <Settings2 className="text-slate-300" size={15} />
          <Text className="text-slate-300 text-xs font-semibold">Gerenciar</Text>
        </TouchableOpacity>
      </View>

      <Text className="text-slate-50 text-xl font-bold tracking-tight mt-4" numberOfLines={1}>
        {routine.title}
      </Text>
      <Text
        className="text-slate-400 text-xs font-medium mt-1 mb-4 tabular-nums"
        style={{ fontVariant: ['tabular-nums'] }}
      >
        {exerciseCount} exercícios · {totalSets} séries
      </Text>

      <View className="bg-slate-950 rounded-2xl p-4 gap-2 mb-4 border border-slate-800">
        {preview.length === 0 ? (
          <Text className="text-slate-500 text-xs">Nenhum exercício adicionado</Text>
        ) : (
          preview.map((ex, idx) => (
            <View key={ex.id || idx} className="flex-row items-center justify-between gap-2">
              <Text className="text-slate-200 text-sm font-medium flex-1 min-w-0" numberOfLines={1}>
                {ex.name}
              </Text>
              <Text
                className="text-slate-300 text-sm font-num tabular-nums"
                style={{ fontVariant: ['tabular-nums'] }}
              >
                {ex.defaultSets} × {ex.defaultReps}
              </Text>
            </View>
          ))
        )}
        {remaining > 0 && (
          <Text className="text-blue-400 text-xs font-semibold mt-1">
            + {remaining} {remaining === 1 ? 'exercício' : 'exercícios'}
          </Text>
        )}
      </View>

      <TouchableOpacity
        className="bg-blue-600 hover:bg-blue-500 focus:ring-2 focus:ring-blue-400 rounded-2xl min-h-[44px] flex-row items-center justify-center gap-2 py-2 transition-all duration-300"
        onPress={onStartWorkout}
        activeOpacity={0.85}
      >
        <Play className="text-white" size={16} />
        <Text className="text-white font-bold text-sm">Iniciar Treino</Text>
      </TouchableOpacity>
    </View>
  );
};
