import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Dumbbell, Play } from 'lucide-react-native';
import { WorkoutRoutine } from '../../../shared/types';
import { getRoutineSummary } from '../../workout';

interface QuickRoutinesListProps {
  routines: WorkoutRoutine[];
  onSeeAll: () => void;
  onStartRoutine: (routine: WorkoutRoutine) => void;
}

export const QuickRoutinesList: React.FC<QuickRoutinesListProps> = ({
  routines,
  onSeeAll,
  onStartRoutine,
}) => {
  return (
    <View className="w-full max-w-5xl mx-auto">
      <View className="flex-row justify-between items-center px-4 md:px-6 mt-6 mb-4">
        <Text className="text-slate-50 text-lg font-bold tracking-tight">Treinos do Dia</Text>
        <TouchableOpacity className="min-h-[44px] justify-center px-2" onPress={onSeeAll} activeOpacity={0.7}>
          <Text className="text-blue-500 text-sm font-semibold">Ver Todos</Text>
        </TouchableOpacity>
      </View>

      <View className="px-4 md:px-6 flex-col md:flex-row md:flex-wrap gap-4">
        {routines.slice(0, 3).map((routine) => {
          const { exerciseCount, totalSets } = getRoutineSummary(routine);
          return (
            <TouchableOpacity
              key={routine.id}
              className="w-full md:w-[48%] bg-slate-900 rounded-3xl p-4 md:p-6 border border-slate-800 hover:border-slate-700 transition-all duration-300"
              onPress={() => onStartRoutine(routine)}
              activeOpacity={0.85}
            >
              <View className="flex-row justify-between items-center gap-2 mb-2">
                <Dumbbell className="text-blue-500" size={18} />
                <Text className="text-blue-400 text-xs font-semibold bg-blue-500/15 px-3 py-1 rounded-full shrink" numberOfLines={1}>
                  {routine.target_muscle}
                </Text>
              </View>
              <Text className="text-slate-50 text-lg font-bold tracking-tight" numberOfLines={1}>{routine.title}</Text>
              <Text style={{ fontVariant: ['tabular-nums'] }} className="text-slate-400 text-xs mt-1 mb-4">
                {exerciseCount} {exerciseCount === 1 ? 'exercício' : 'exercícios'} · {totalSets} séries
              </Text>
              <View className="flex-row items-center justify-center bg-blue-600 hover:bg-blue-500 min-h-[44px] rounded-2xl gap-2 transition-all duration-300">
                <Play className="text-white" size={14} fill="currentColor" />
                <Text className="text-white font-bold text-xs tracking-wide">Iniciar Treino</Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};
