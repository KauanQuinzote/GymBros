import React from 'react';
import { View } from 'react-native';
import { Text } from '../../../shared/components/ui';
import { DeltaTone, formatDelta, formatNumber } from '../../../shared/utils/numberFormat';

interface WeekTotals {
  workouts: number;
  tonnageKg: number;
  minutes: number;
}

interface WeekStatsTilesProps {
  current: WeekTotals;
  previous: WeekTotals;
}

const TONE: Record<DeltaTone, string> = { up: 'text-emerald-400', down: 'text-orange-400', flat: 'text-slate-400' };

const formatMinutes = (min: number) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)}h${String(min % 60).padStart(2, '0')}`);

const Tile: React.FC<{ label: string; value: string; unit?: string; delta: ReturnType<typeof formatDelta> }> = ({ label, value, unit, delta }) => (
  <View accessible accessibilityLabel={`${label}: ${value}${unit ? ` ${unit}` : ''}${delta ? `, ${delta.text}` : ''}`} className="flex-1 bg-slate-900 border border-slate-800 rounded-2xl p-3 gap-1">
    <Text className="text-slate-400 text-[11px] font-semibold uppercase tracking-widest">{label}</Text>
    <Text className="text-slate-50 text-2xl font-num tabular-nums">
      {value}
      {unit ? <Text className="text-slate-400 text-xs font-medium"> {unit}</Text> : null}
    </Text>
    <Text className={`text-sm font-num ${delta ? TONE[delta.tone] : 'text-slate-600'}`}>{delta ? delta.text : '—'}</Text>
  </View>
);

/** Bloco de métricas da semana: rótulo, valor e variação contra a semana anterior. */
export const WeekStatsTiles: React.FC<WeekStatsTilesProps> = ({ current, previous }) => (
  <View className="flex-row gap-2">
    <Tile label="Volume" value={formatNumber(current.tonnageKg, 0)} unit="kg" delta={formatDelta(current.tonnageKg, previous.tonnageKg)} />
    <Tile label="Treinos" value={String(current.workouts)} delta={formatDelta(current.workouts, previous.workouts)} />
    <Tile label="Tempo" value={formatMinutes(current.minutes)} delta={formatDelta(current.minutes, previous.minutes)} />
  </View>
);
