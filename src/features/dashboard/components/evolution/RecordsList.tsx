import React from 'react';
import { View } from 'react-native';
import { Text } from '../../../../shared/components/ui';
import { PersonalRecord } from '../../../workout';
import { formatNumber, formatShortDate } from '../../utils/evolutionFormatters';

interface RecordsListProps {
  records: PersonalRecord[];
}

/** Recordes recentes: a série que bateu o melhor 1RM estimado anterior e por quanto. */
export const RecordsList: React.FC<RecordsListProps> = ({ records }) => {
  if (records.length === 0) {
    return (
      <View className="bg-slate-900 border border-slate-800 rounded-3xl p-4">
        <Text className="text-slate-400 text-sm">Nenhum recorde neste período. O próximo aparece aqui assim que você superar uma marca.</Text>
      </View>
    );
  }
  return (
    <View className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden">
      {records.map((r, i) => (
        <View key={`${r.exercise_name}-${r.date}-${i}`} className={`flex-row items-center gap-3 px-4 py-3 ${i < records.length - 1 ? 'border-b border-slate-800' : ''}`}>
          <View className="flex-1 min-w-0">
            <Text className="text-slate-50 text-[15px] font-semibold" numberOfLines={1}>{r.exercise_name}</Text>
            <Text className="text-slate-400 text-[13px] tabular-nums">
              {formatNumber(r.weight_kg)} kg × {r.reps} · {formatShortDate(r.date)}
            </Text>
          </View>
          <View className="items-end">
            <Text className="text-amber-400 text-xl font-num tabular-nums">{formatNumber(r.estimated_1rm)} kg</Text>
            <Text className="text-emerald-400 text-sm font-num tabular-nums">
              +{formatNumber(r.estimated_1rm - r.previous_best_1rm)} kg
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
};
