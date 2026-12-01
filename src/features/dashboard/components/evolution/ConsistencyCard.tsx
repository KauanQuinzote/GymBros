import React, { useState } from 'react';
import { View } from 'react-native';
import { Text } from '../../../../shared/components/ui';
import { FrequencyBucket } from '../../../workout';
import { formatNumber } from '../../utils/evolutionFormatters';
import { BarChart } from './BarChart';

interface ConsistencyCardProps {
  unit: 'week' | 'month';
  buckets: FrequencyBucket[];
  average: number;
}

/** Frequência por semana ou mês, com a média do período como referência. */
export const ConsistencyCard: React.FC<ConsistencyCardProps> = ({ unit, buckets, average }) => {
  const [width, setWidth] = useState(0);
  const per = unit === 'week' ? 'semana' : 'mês';
  const labels = buckets.length <= 6 ? buckets : [buckets[0], buckets[Math.floor(buckets.length / 2)], buckets[buckets.length - 1]];

  return (
    <View className="bg-slate-900 border border-slate-800 rounded-3xl p-4 gap-3">
      <Text className="text-slate-50 text-[15px] font-semibold">
        <Text className="tabular-nums">{formatNumber(average)}</Text> treinos por {per} em média
      </Text>
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        <BarChart values={buckets.map((b) => b.count)} width={width} average={average} />
      </View>
      <View className="flex-row justify-between">
        {labels.map((b) => (
          <Text key={b.start} className="text-slate-500 text-[11px] font-semibold tabular-nums">{b.label}</Text>
        ))}
      </View>
    </View>
  );
};
