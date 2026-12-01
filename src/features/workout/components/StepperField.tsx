import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Plus, Minus } from 'lucide-react-native';
import { Text, TextInput } from '../../../shared/components/ui';
import { stepperFontSize } from '../utils/workoutFormatters';

export interface StepperFieldProps {
  label: string; value: string; inputLabel: string; decLabel: string; incLabel: string;
  onChangeText: (v: string) => void; onDec: () => void; onInc: () => void;
  /** Carga aceita decimal (vírgula); repetições, só inteiros. */
  decimal?: boolean;
  /** Bloco estreito: rótulo à esquerda e controle ocupando o resto da linha. */
  stacked?: boolean;
}

/** Largura (px) do bloco de campos abaixo da qual Carga e Reps não cabem lado a lado (medido no web). */
export const SIDE_BY_SIDE_MIN_WIDTH = 300;

/** Campo numérico com botões − e + (carga ou repetições). */
export const StepperField: React.FC<StepperFieldProps> = ({
  label, value, inputLabel, decLabel, incLabel, onChangeText, onDec, onInc, decimal = false, stacked = false,
}) => (
  <View className={stacked ? 'flex-row items-center gap-3' : 'flex-1 min-w-0 gap-2'}>
    <Text className={`text-slate-400 text-[11px] font-semibold uppercase tracking-widest ${stacked ? 'w-20' : ''}`}>{label}</Text>
    <View className={`flex-row items-center bg-slate-900 border border-slate-800 rounded-2xl h-14 px-1 ${stacked ? 'flex-1 min-w-0' : ''}`}>
      <TouchableOpacity accessibilityLabel={decLabel} className="bg-slate-800 hover:bg-slate-700 min-h-[44px] min-w-[44px] rounded-xl items-center justify-center" onPress={onDec}>
        <Minus className="text-slate-50" size={16} />
      </TouchableOpacity>
      <TextInput accessibilityLabel={inputLabel} className="flex-1 min-w-0 px-0.5 text-slate-50 font-num text-center tabular-nums" style={{ fontSize: stacked ? 28 : stepperFontSize(value) }} keyboardType={decimal ? 'decimal-pad' : 'number-pad'} maxLength={decimal ? 7 : 3} value={value} onChangeText={onChangeText} />
      <TouchableOpacity accessibilityLabel={incLabel} className="bg-slate-800 hover:bg-slate-700 min-h-[44px] min-w-[44px] rounded-xl items-center justify-center" onPress={onInc}>
        <Plus className="text-slate-50" size={16} />
      </TouchableOpacity>
    </View>
  </View>
);
