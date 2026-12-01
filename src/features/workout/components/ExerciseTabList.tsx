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
    <ScrollView horizontal showsHorizontalScrollIndicator={false} className="px-4 md:px-6 my-4">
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
            className={`min-h-[44px] flex-row items-center px-4 rounded-2xl mr-2 border gap-2 transition-all duration-300 ${
              isCurrent ? 'bg-blue-600 border-blue-500' : 'bg-slate-900 hover:bg-slate-800 border-slate-800'
            }`}
            onPress={() => onSelectExercise(idx)}
            activeOpacity={0.8}
          >
            <Text className={`text-xs ${isCurrent ? 'text-white font-bold' : 'text-slate-300 font-semibold'}`}>
              {idx + 1}. {ex.name}
            </Text>

            <View
              className={`flex-row items-center px-2 py-0.5 rounded-full gap-1 ${
                isDone ? 'bg-emerald-500' : isCurrent ? 'bg-blue-500' : 'bg-slate-800'
              }`}
            >
              {isDone && <Check className="text-white" size={11} />}
              <Text className="text-white text-xs font-num tabular-nums">
                {completed}/{target}
              </Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};
