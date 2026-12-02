import React, { useState } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Text } from '../../../shared/components/ui';
import { ChevronDown, Trash2 } from 'lucide-react-native';
import { ConfirmModal } from './ConfirmModal';

export interface ActiveWorkoutTopProps {
  routineName: string;
  broPointsEarned: number;
  elapsedText?: string;
  /** Nenhuma série ou cardio registrado: o treino não pode ser concluído. */
  isEmpty?: boolean;
  onMinimize: () => void;
  onDiscard: () => void;
  onComplete: () => void;
}

const EMPTY_MESSAGE = 'Registre pelo menos uma série ou um cardio para o treino contar. Quer descartar este treino?';

export const ActiveWorkoutTop: React.FC<ActiveWorkoutTopProps> = ({
  routineName,
  broPointsEarned,
  elapsedText,
  isEmpty = false,
  onMinimize,
  onDiscard,
  onComplete,
}) => {
  const [confirm, setConfirm] = useState<'discard' | 'empty' | null>(null);

  return (
    <View className="bg-slate-900 border-b border-slate-800">
      <View className="w-full max-w-5xl mx-auto flex-row items-center justify-between py-4 px-4 md:px-6 gap-2">
        <View className="shrink-0">
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Minimizar treino"
            className="min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl bg-slate-800 hover:bg-slate-700 transition-all duration-300"
            onPress={onMinimize}
            activeOpacity={0.7}
          >
            <ChevronDown className="text-slate-300" size={20} />
          </TouchableOpacity>
        </View>

        <View className="flex-1 min-w-0 items-center px-2">
          <Text className="text-slate-50 text-base font-bold w-full text-center" numberOfLines={1}>
            {routineName}
          </Text>
          <View className="flex-row items-center gap-2 mt-1">
            <Text className="text-slate-300 text-base font-num tabular-nums">
              {elapsedText ?? '00:00'}
            </Text>
            <Text className="text-slate-600 text-xs">|</Text>
            <Text className="text-amber-400 text-base font-num tabular-nums">
              {broPointsEarned} pts
            </Text>
          </View>
        </View>

        <View className="flex-row items-center gap-2 shrink-0">
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Descartar treino"
            className="min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl bg-slate-800 hover:bg-slate-700 transition-all duration-300"
            onPress={() => setConfirm('discard')}
            activeOpacity={0.7}
          >
            <Trash2 className="text-rose-500" size={18} />
          </TouchableOpacity>

          <TouchableOpacity
            accessibilityRole="button"
            className="bg-emerald-500 hover:bg-emerald-400 px-4 min-h-[44px] rounded-2xl items-center justify-center transition-all duration-300"
            onPress={isEmpty ? () => setConfirm('empty') : onComplete}
            activeOpacity={0.8}
          >
            <Text className="text-white font-bold text-xs">Finalizar</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ConfirmModal
        visible={confirm !== null}
        title={confirm === 'empty' ? 'Treino vazio' : 'Descartar treino?'}
        message={confirm === 'empty' ? EMPTY_MESSAGE : 'O progresso registrado nesta sessão será perdido.'}
        confirmLabel="Descartar"
        onCancel={() => setConfirm(null)}
        onConfirm={() => { setConfirm(null); onDiscard(); }}
      />
    </View>
  );
};
