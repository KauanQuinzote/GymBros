import React, { useState } from 'react';
import { View, TouchableOpacity, ScrollView } from 'react-native';
import { Text } from '../../../../shared/components/ui';
import { ProgressionStatus, ProgressiveOverloadPoint } from '../../../workout';
import { formatNumber } from '../../utils/evolutionFormatters';
import { LineChart } from './LineChart';

interface ProgressionCardProps {
  exercises: string[];
  exercise: string | null;
  series: ProgressiveOverloadPoint[];
  status: ProgressionStatus;
  onSelectExercise: (name: string) => void;
}

/** Converte o status em uma frase que diz o que fazer no próximo treino. */
export const describeStatus = (status: ProgressionStatus): { text: string; tone: string } => {
  if (status.kind === 'insufficient') {
    const missing = 3 - status.sessions;
    return { text: `Registre mais ${missing} ${missing === 1 ? 'sessão' : 'sessões'} deste exercício para ver a tendência.`, tone: 'text-slate-400' };
  }
  if (status.kind === 'stalled') {
    return { text: `Sem recorde há ${status.weeksSinceBest} semanas. No próximo treino, tente +2,5 kg com as mesmas reps ou +1 rep com a mesma carga.`, tone: 'text-amber-400' };
  }
  const delta = status.deltaPct > 0 ? `+${status.deltaPct}% no período. ` : '';
  return { text: `Subindo: ${delta}Continue aumentando carga ou reps aos poucos.`, tone: 'text-emerald-400' };
};

/** Meio da Evolução: 1RM estimado ao longo do tempo para o exercício escolhido. */
export const ProgressionCard: React.FC<ProgressionCardProps> = ({ exercises, exercise, series, status, onSelectExercise }) => {
  const [width, setWidth] = useState(0);
  const last = series[series.length - 1];
  const insight = describeStatus(status);

  return (
    <View className="bg-slate-900 border border-slate-800 rounded-3xl p-4 gap-3">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {exercises.slice(0, 8).map((name) => {
          const active = name === exercise;
          return (
            <TouchableOpacity key={name} accessibilityRole="button" accessibilityState={{ selected: active }} onPress={() => onSelectExercise(name)} className={`min-h-[36px] px-3 rounded-xl justify-center border ${active ? 'bg-blue-600 border-blue-600' : 'bg-slate-950 border-slate-800'}`}>
              <Text className={`text-[13px] font-semibold ${active ? 'text-white' : 'text-slate-400'}`}>{name}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {last ? (
        <View className="flex-row items-end justify-between">
          <View>
            <Text className="text-slate-400 text-[11px] font-semibold uppercase tracking-widest">1RM estimado</Text>
            <Text className="text-slate-50 text-4xl font-num tabular-nums">
              {formatNumber(last.estimated_1rm)}<Text className="text-slate-400 text-sm font-medium"> kg</Text>
            </Text>
          </View>
          <Text className="text-slate-400 text-xs tabular-nums">Maior carga {formatNumber(last.max_weight_kg)} kg</Text>
        </View>
      ) : (
        <Text className="text-slate-400 text-sm">Nenhuma série de trabalho neste período.</Text>
      )}

      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        <LineChart values={series.map((p) => p.estimated_1rm)} width={width} />
      </View>

      <Text testID="progression-insight" className={`text-[13px] leading-5 font-medium ${insight.tone}`}>{insight.text}</Text>
    </View>
  );
};
