import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Text } from '../../../shared/components/ui';
import { Plus } from 'lucide-react-native';
import { SectionHeader } from '../../../shared/components/SectionHeader';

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
    <View className="px-4 md:px-6 gap-4 pb-1">
      <View className="flex-row gap-2.5">
        <TouchableOpacity
          accessibilityRole="button"
          className="flex-1 flex-row items-center justify-center bg-slate-50 rounded-2xl min-h-[48px] px-4 gap-2"
          onPress={onCreateRoutine}
          activeOpacity={0.85}
        >
          <Plus className="text-slate-950" size={18} />
          <Text className="text-slate-950 font-semibold text-[15px]">Nova ficha</Text>
        </TouchableOpacity>

        <TouchableOpacity
          accessibilityRole="button"
          className="flex-1 flex-row items-center justify-center bg-slate-900 border border-slate-700 rounded-2xl min-h-[48px] px-4 gap-2"
          onPress={onStartFreeWorkout}
          activeOpacity={0.85}
        >
          <Text className="text-slate-50 font-semibold text-[15px]">Treino livre</Text>
        </TouchableOpacity>
      </View>

      <SectionHeader title={`${routineCount} fichas · ${totalSetsCount} séries`} />
    </View>
  );
};
