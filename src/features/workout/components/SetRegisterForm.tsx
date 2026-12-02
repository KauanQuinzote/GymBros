import React, { useState } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Text } from '../../../shared/components/ui';
import * as Haptics from 'expo-haptics';
import { CheckCircle2 } from 'lucide-react-native';
import { ExerciseDefinition } from '../../../shared/types';
import { stepReps, stepWeightKg } from '../utils/workoutFormatters';
import { SIDE_BY_SIDE_MIN_WIDTH, StepperField } from './StepperField';

export interface SetRegisterFormProps {
  currentExercise: ExerciseDefinition;
  currentSetsCount: number;
  weightKg: string;
  reps: string;
  onChangeWeight: (value: string) => void;
  onChangeReps: (value: string) => void;
  onStepWeight?: (delta: number) => void;
  onStepReps?: (delta: number) => void;
  onAddSet: () => void;
  onNextExercise?: () => void;
  hasNextExercise: boolean;
  /** Controles extras exibidos acima dos campos (ex.: tipo de série avançada). */
  extraControls?: React.ReactNode;
}

export const SetRegisterForm: React.FC<SetRegisterFormProps> = ({
  currentExercise, currentSetsCount, weightKg, reps,
  onChangeWeight, onChangeReps, onStepWeight, onStepReps,
  onAddSet, onNextExercise, hasNextExercise, extraControls,
}) => {
  const targetSets = currentExercise.defaultSets || 4;
  const [stacked, setStacked] = useState(false);
  const handleLogSet = () => {
    try { Promise.resolve(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)).catch(() => {}); } catch {}
    onAddSet();
  };
  const adjustWeight = (d: number) => (onStepWeight ? onStepWeight(d) : onChangeWeight(stepWeightKg(weightKg, d)));
  const adjustReps = (d: number) => (onStepReps ? onStepReps(d) : onChangeReps(stepReps(reps, d)));

  if (currentSetsCount >= targetSets) {
    return (
      <View className="bg-emerald-500/10 rounded-2xl p-4 border border-emerald-500/30 items-center">
        <CheckCircle2 className="text-emerald-400" size={24} />
        <Text className="text-emerald-400 font-bold text-sm mt-1">Exercício Concluído!</Text>
        <Text className="text-slate-400 text-xs mt-0.5 text-center tabular-nums">
          Todas as {targetSets} séries programadas foram executadas.
        </Text>
        <View className="flex-row gap-2 mt-4 w-full">
          <TouchableOpacity className="flex-1 bg-slate-800 hover:bg-slate-700 min-h-[44px] px-2 rounded-xl items-center justify-center transition-all duration-300" onPress={handleLogSet} activeOpacity={0.8}>
            <Text className="text-slate-50 font-bold text-xs text-center">Série Extra (+10 pts)</Text>
          </TouchableOpacity>
          {hasNextExercise && onNextExercise && (
            <TouchableOpacity className="flex-1 bg-blue-600 hover:bg-blue-500 min-h-[44px] px-2 rounded-xl items-center justify-center transition-all duration-300" onPress={onNextExercise} activeOpacity={0.8}>
              <Text className="text-white font-bold text-xs text-center">Próximo Exercício</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  }

  return (
    <View className="bg-slate-950 rounded-2xl p-4 border border-slate-800">
      <Text className="text-slate-50 text-[15px] font-semibold mb-3.5 tabular-nums">
        Série {currentSetsCount + 1} de {targetSets}
      </Text>
      <View className="gap-4 mb-4">
        {extraControls}
        <View className={stacked ? 'gap-3' : 'flex-row gap-3'} onLayout={(e) => setStacked(e.nativeEvent.layout.width < SIDE_BY_SIDE_MIN_WIDTH)}>
          <StepperField stacked={stacked} decimal label="Carga · kg" value={weightKg} inputLabel="Carga em kg" decLabel="Diminuir carga" incLabel="Aumentar carga" onChangeText={onChangeWeight} onDec={() => adjustWeight(-2.5)} onInc={() => adjustWeight(2.5)} />
          <StepperField stacked={stacked} label="Reps" value={reps} inputLabel="Repetições" decLabel="Diminuir repetições" incLabel="Aumentar repetições" onChangeText={onChangeReps} onDec={() => adjustReps(-1)} onInc={() => adjustReps(1)} />
        </View>
      </View>
      <TouchableOpacity accessibilityRole="button" className="flex-row bg-blue-600 hover:bg-blue-500 min-h-[52px] rounded-2xl justify-center items-center gap-2.5" onPress={handleLogSet} activeOpacity={0.8}>
        <Text className="text-white font-semibold text-[15px]">Concluir série</Text>
        <View className="bg-white/15 px-2 py-0.5 rounded-lg">
          <Text className="text-white text-[15px] font-num">+10</Text>
        </View>
      </TouchableOpacity>
    </View>
  );
};
