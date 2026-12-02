import React from 'react';
import { View } from 'react-native';
import { Text } from '../../../../shared/components/ui';
import { ComparisonRow, ReferenceSummary } from '../../../workout';
import { DistributionBar } from './DistributionBar';

const Reference: React.FC<{ label: string; dot: string; summary: ReferenceSummary | null; missing: string }> = ({ label, dot, summary, missing }) => (
  <View className="flex-1 gap-0.5">
    <View className="flex-row items-center gap-1.5">
      <View className={`w-2 h-2 rounded-full ${dot}`} />
      <Text className="text-slate-400 text-xs font-semibold">{label}</Text>
      {summary?.median ? <Text className="text-slate-500 text-xs font-num tabular-nums">mediana {summary.median}</Text> : null}
    </View>
    <Text className="text-slate-200 text-[13px] leading-[18px]">{summary ? summary.text ?? ' ' : missing}</Text>
  </View>
);

/** Uma métrica: seu valor, a régua do app e o resumo contra o grupo e contra todos. */
export const ComparisonMetricRow: React.FC<{ row: ComparisonRow }> = ({ row }) => (
  <View testID={`comparison-${row.key}`} className="bg-slate-900 border border-slate-800 rounded-3xl p-4 gap-3">
    <View className="flex-row items-baseline justify-between gap-3">
      <Text className="text-slate-300 text-sm font-semibold flex-1">{row.title}</Text>
      <Text className="text-slate-50 text-2xl font-num tabular-nums">{row.mine}</Text>
    </View>
    {row.empty ? <Text className="text-slate-500 text-xs -mt-2">{row.empty}</Text> : null}
    {row.range ? <DistributionBar {...row.range} /> : null}
    <View className="flex-row gap-3">
      <Reference label="Seu grupo" dot="bg-emerald-400" summary={row.group} missing="Sem grupo para comparar" />
      <Reference label="Todos" dot="bg-slate-300" summary={row.app} missing="Indisponível agora" />
    </View>
  </View>
);
