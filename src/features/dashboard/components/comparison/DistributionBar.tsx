import React from 'react';
import { View } from 'react-native';

interface DistributionBarProps {
  /** Faixa típica do app: decis 10% e 90%. */
  low: number;
  high: number;
  appMedian: number;
  groupMedian: number | null;
  mine: number | null;
}

/**
 * Régua da métrica: faixa onde estão 80% do app, a mediana do app e do grupo,
 * e o ponto azul do usuário. Mínimo e máximo do app não existem aqui de propósito (ADR 007).
 */
export const DistributionBar: React.FC<DistributionBarProps> = ({ low, high, appMedian, groupMedian, mine }) => {
  const points = [low, high, appMedian, ...(groupMedian === null ? [] : [groupMedian]), ...(mine === null ? [] : [mine])];
  const min = Math.min(...points);
  const max = Math.max(...points);
  const pad = (max - min || 1) * 0.12;
  const at = (v: number) => `${((v - min + pad) / (max - min + 2 * pad)) * 100}%` as `${number}%`;

  return (
    <View accessible={false} className="h-6 justify-center">
      <View className="h-1.5 rounded-full bg-slate-800" />
      <View className="absolute h-1.5 rounded-full bg-slate-600" style={{ left: at(low), right: `${100 - parseFloat(at(high))}%` }} />
      <View className="absolute w-0.5 h-4 rounded-full bg-slate-300" style={{ left: at(appMedian) }} />
      {groupMedian !== null && <View className="absolute w-0.5 h-4 rounded-full bg-emerald-400" style={{ left: at(groupMedian) }} />}
      {mine !== null && (
        <View
          testID="distribution-mine"
          className="absolute w-3.5 h-3.5 -ml-[7px] rounded-full bg-blue-500 border-2 border-slate-950"
          style={{ left: at(mine) }}
        />
      )}
    </View>
  );
};
