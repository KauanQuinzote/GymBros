import React from 'react';
import { View } from 'react-native';
import { Text } from '../../../shared/components/ui';
import { CheckCircle2 } from 'lucide-react-native';
import { WorkoutSetLog } from '../../../shared/types';
import { SetTypeBadge } from './SetTypeBadge';
import { formatWeight } from '../../../shared/utils/numberFormat';

interface SetRowItemProps {
  log: WorkoutSetLog;
  /** Série correspondente do treino anterior (coluna "Anterior"). */
  previous?: WorkoutSetLog | null;
}

/** Linha de uma série registrada, com badge do tipo e drops de um Drop-set. */
export const SetRowItem: React.FC<SetRowItemProps> = ({ log, previous }) => {
  const isPreparatory = log.set_type === 'warmup' || log.set_type === 'feeder';
  const valueTone = isPreparatory ? 'text-slate-400' : 'text-slate-50';
  const drops = log.set_type === 'dropset' ? log.dropset_subsets ?? [] : [];

  return (
    <View testID={`set-row-${log.id}`} className="py-2 border-b border-slate-800">
      <View className="flex-row justify-between items-center">
        <View className="flex-1 flex-row justify-center items-center gap-1">
          <Text className="text-blue-500 text-base font-num tabular-nums">#{log.set_number}</Text>
          <SetTypeBadge setType={log.set_type} />
        </View>
        <Text testID={`set-row-previous-${log.id}`} className="text-slate-500 text-sm font-num font-medium flex-1 text-center tabular-nums">
          {previous ? `${formatWeight(previous.weight_kg)} × ${previous.reps}` : '—'}
        </Text>
        <Text className={`${valueTone} text-lg font-num flex-1 text-center tabular-nums`}>
          {formatWeight(log.weight_kg)}
          <Text className="text-slate-400 text-xs font-medium"> kg</Text>
        </Text>
        <Text className={`${valueTone} text-lg font-num flex-1 text-center tabular-nums`}>
          {log.reps}
        </Text>
        <View className="flex-1 flex-row justify-center items-center gap-1">
          {log.is_pr && <Text className="text-amber-400 text-xs font-num font-bold tracking-wider">PR</Text>}
          <CheckCircle2 className="text-emerald-400" size={16} />
        </View>
      </View>

      {drops.map((drop, idx) => (
        <View key={`${log.id}-drop-${idx}`} className="flex-row justify-between items-center pt-1">
          <Text className="text-yellow-300 text-[11px] font-semibold flex-1 text-center">
            Drop {idx + 1}
          </Text>
          <Text className="text-slate-300 text-sm font-num font-medium flex-1 text-center tabular-nums">{formatWeight(drop.weight_kg)} kg</Text>
          <Text className="text-slate-300 text-sm font-num font-medium flex-1 text-center tabular-nums">{drop.reps} reps</Text>
          <View className="flex-1" />
        </View>
      ))}

      {log.set_type === 'biset' && log.biset_linked_exercise && (
        <Text className="text-cyan-400 text-[11px] text-center pt-1" numberOfLines={1}>
          Bi-set com {log.biset_linked_exercise}
        </Text>
      )}
    </View>
  );
};
