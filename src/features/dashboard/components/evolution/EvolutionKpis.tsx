import React from 'react';
import { View } from 'react-native';
import { Text } from '../../../../shared/components/ui';
import { DeltaTone, formatDelta, formatTonnage } from '../../utils/evolutionFormatters';

interface EvolutionKpisProps {
  workouts: number;
  tonnageKg: number;
  prCount: number;
  previous: { workouts: number; tonnageKg: number } | null;
}

const TONE: Record<DeltaTone, string> = { up: 'text-emerald-400', down: 'text-orange-400', flat: 'text-slate-400' };

const Tile: React.FC<{ label: string; value: string; unit?: string; delta?: ReturnType<typeof formatDelta> }> = ({ label, value, unit, delta }) => (
  <View accessible accessibilityLabel={`${label}: ${value}${unit ? ` ${unit}` : ''}${delta ? `, ${delta.text}` : ''}`} className="flex-1 bg-slate-900 border border-slate-800 rounded-2xl p-3 gap-1">
    <Text className="text-slate-400 text-[11px] font-semibold uppercase tracking-widest">{label}</Text>
    <Text className="text-slate-50 text-3xl font-num tabular-nums">
      {value}
      {unit ? <Text className="text-slate-400 text-xs font-medium"> {unit}</Text> : null}
    </Text>
    <Text className={`text-sm font-num tabular-nums ${delta ? TONE[delta.tone] : 'text-slate-600'}`}>
      {delta ? `${delta.text} vs anterior` : ' '}
    </Text>
  </View>
);

/** Topo da Evolução: três números, cada um comparado ao período anterior de mesma duração. */
export const EvolutionKpis: React.FC<EvolutionKpisProps> = ({ workouts, tonnageKg, prCount, previous }) => {
  const tonnage = formatTonnage(tonnageKg);
  return (
    <View className="flex-row gap-2">
      <Tile label="Treinos" value={String(workouts)} delta={formatDelta(workouts, previous?.workouts ?? null)} />
      <Tile label="Volume" value={tonnage.value} unit={tonnage.unit} delta={formatDelta(tonnageKg, previous?.tonnageKg ?? null)} />
      <Tile label="Recordes" value={String(prCount)} />
    </View>
  );
};
