import React from 'react';
import { ScrollView, TouchableOpacity, View } from 'react-native';
import { Text } from '../../../shared/components/ui';
import { Check } from 'lucide-react-native';
import { ExerciseDefinition, WorkoutSetLog } from '../../../shared/types';
import { computeExerciseProgress } from '../utils/workoutFormatters';

interface ExerciseTabListProps {
  exercises: ExerciseDefinition[];
  activeExerciseIndex: number;
  currentSetLogs: WorkoutSetLog[];
  onSelectExercise: (index: number) => void;
}

export const ExerciseTabList: React.FC<ExerciseTabListProps> = ({
  exercises,
  activeExerciseIndex,
  currentSetLogs,
  onSelectExercise,
}) => {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} className="px-4 md:px-6 my-3">
      {exercises.map((ex, idx) => {
        const isCurrent = idx === activeExerciseIndex;
        const { completed, target, isDone } = computeExerciseProgress(
          currentSetLogs,
          ex.name,
          ex.defaultSets || 4
        );

        return (
          <TouchableOpacity
            key={ex.id || idx}
            accessibilityRole="button"
            accessibilityLabel={`${idx + 1}. ${ex.name}`}
            className={`min-h-[40px] flex-row items-center px-3 rounded-xl mr-2 border gap-1.5 transition-all duration-300 ${
              isCurrent ? 'bg-blue-600 border-blue-600' : 'bg-slate-900 hover:bg-slate-800 border-slate-800'
            }`}
            onPress={() => onSelectExercise(idx)}
            activeOpacity={0.8}
          >
            <Text className={`text-[13px] font-semibold ${isCurrent ? 'text-white' : 'text-slate-400'}`}>
              {ex.name}
            </Text>

            <View className="flex-row items-center gap-1">
              {isDone && <Check className={isCurrent ? 'text-white' : 'text-emerald-400'} size={12} />}
              <Text className={`text-sm font-num tabular-nums ${isCurrent ? 'text-white/80' : isDone ? 'text-emerald-400' : 'text-slate-500'}`}>
                {completed}/{target}
              </Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};
