import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { SectionHeader } from '../../../shared/components/SectionHeader';
import { Text } from '../../../shared/components/ui';
import { Play } from 'lucide-react-native';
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
  if (routines.length === 0) return null;
  return (
    <View>
      <SectionHeader title="Treinos do dia" actionLabel="Ver todos" onAction={onSeeAll} />
      <View className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden">
        {routines.slice(0, 3).map((routine, idx, list) => {
          const { exerciseCount, totalSets } = getRoutineSummary(routine);
          return (
            <View key={routine.id} className={`flex-row items-center gap-3 px-4 py-3 ${idx < list.length - 1 ? 'border-b border-slate-800' : ''}`}>
              <View className="flex-1 min-w-0">
                <Text className="text-slate-50 text-base font-semibold" numberOfLines={1}>{routine.title}</Text>
                <Text className="text-slate-400 text-[13px]">
                  {exerciseCount} {exerciseCount === 1 ? 'exercício' : 'exercícios'} · <Text className="text-slate-300 text-[15px] font-num">{totalSets}</Text> séries
                </Text>
              </View>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={`Iniciar ${routine.title}`}
                className="flex-row items-center gap-1.5 bg-blue-600 min-h-[44px] px-4 rounded-xl"
                onPress={() => onStartRoutine(routine)}
                activeOpacity={0.85}
              >
                <Play className="text-white" size={13} fill="currentColor" />
                <Text className="text-white text-sm font-semibold">Iniciar</Text>
              </TouchableOpacity>
            </View>
          );
        })}
      </View>
    </View>
  );
};
