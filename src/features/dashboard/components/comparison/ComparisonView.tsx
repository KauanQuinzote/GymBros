import React from 'react';
import { View, ActivityIndicator } from 'react-native';
import { Text } from '../../../../shared/components/ui';
import { useComparison } from '../../hooks/useComparison';
import { ComparisonHeader } from './ComparisonHeader';
import { ComparisonMetricRow } from './ComparisonMetricRow';

/** Modo "Comparar": seus números contra o seu grupo e contra todos os usuários (ADR 007). */
export const ComparisonView: React.FC<{ now?: Date }> = ({ now }) => {
  const c = useComparison(now);

  return (
    <>
      <ComparisonHeader status={c.status} group={c.group} appCount={c.appCount} onRetry={c.retry} />
      {c.isLoading ? (
        <ActivityIndicator color="#3B82F6" />
      ) : (
        <View className="gap-3">
          {c.rows.map((row) => (
            <ComparisonMetricRow key={row.key} row={row} />
          ))}
          <View className="flex-row flex-wrap gap-x-4 gap-y-1 px-1">
            <Legend dot="bg-blue-500" label="Você" />
            <Legend dot="bg-emerald-400" label="Mediana do grupo" />
            <Legend dot="bg-slate-300" label="Mediana do app" />
            <Legend dot="bg-slate-600" label="Onde está a maioria do app" />
          </View>
        </View>
      )}
    </>
  );
};

const Legend: React.FC<{ dot: string; label: string }> = ({ dot, label }) => (
  <View className="flex-row items-center gap-1.5">
    <View className={`w-2 h-2 rounded-full ${dot}`} />
    <Text className="text-slate-500 text-xs">{label}</Text>
  </View>
);
