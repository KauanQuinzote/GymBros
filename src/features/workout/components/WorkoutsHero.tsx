import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Text } from '../../../shared/components/ui';
import { Plus, Zap } from 'lucide-react-native';

interface WorkoutsHeroProps {
  routineCount: number;
  totalSetsCount: number;
  onCreateRoutine: () => void;
  onStartFreeWorkout: () => void;
}

export const WorkoutsHero: React.FC<WorkoutsHeroProps> = ({
  routineCount,
  totalSetsCount,
  onCreateRoutine,
  onStartFreeWorkout,
}) => {
  return (
    <View className="px-4 md:px-6 pt-6 pb-4">
      <Text className="text-slate-50 text-3xl md:text-4xl font-bold tracking-tight">Treinos</Text>
      <Text
        className="text-slate-400 text-sm font-medium mt-2 tabular-nums"
        style={{ fontVariant: ['tabular-nums'] }}
      >
        {routineCount} fichas · {totalSetsCount} séries
      </Text>

      <View className="flex-row gap-4 mt-4">
        <TouchableOpacity
          className="flex-1 flex-row items-center justify-center bg-blue-600 hover:bg-blue-500 focus:ring-2 focus:ring-blue-400 rounded-2xl min-h-[44px] px-4 py-2 gap-2 transition-all duration-300"
          onPress={onCreateRoutine}
          activeOpacity={0.85}
        >
          <Plus className="text-white" size={18} />
          <Text className="text-white font-bold text-sm">Nova Ficha</Text>
        </TouchableOpacity>

        <TouchableOpacity
          className="flex-1 flex-row items-center justify-center bg-slate-900 hover:bg-slate-800 focus:ring-2 focus:ring-slate-600 border border-slate-800 rounded-2xl min-h-[44px] px-4 py-2 gap-2 transition-all duration-300"
          onPress={onStartFreeWorkout}
          activeOpacity={0.85}
        >
          <Zap className="text-emerald-400" size={18} />
          <Text className="text-slate-50 font-semibold text-sm">Treino Livre</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};
