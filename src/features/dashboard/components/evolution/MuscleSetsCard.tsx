import React from 'react';
import { View } from 'react-native';
import { Text } from '../../../../shared/components/ui';

interface MuscleSetsCardProps {
  items: { muscle: string; sets: number }[];
}

export const WEEKLY_SETS_REFERENCE = 10;

/**
 * Séries de trabalho por grupo muscular nos últimos 7 dias, com a marca de 10 séries.
 * Referência: Schoenfeld, Ogborn & Krieger (2017), dose-resposta entre séries semanais e hipertrofia.
 */
export const MuscleSetsCard: React.FC<MuscleSetsCardProps> = ({ items }) => {
  if (items.length === 0) {
    return (
      <View className="bg-slate-900 border border-slate-800 rounded-3xl p-4">
        <Text className="text-slate-400 text-sm">Nenhuma série registrada nos últimos 7 dias.</Text>
      </View>
    );
  }
  const scale = Math.max(20, ...items.map((i) => i.sets));
  const markPct = (WEEKLY_SETS_REFERENCE / scale) * 100;

  return (
    <View className="bg-slate-900 border border-slate-800 rounded-3xl p-4 gap-3">
      {items.map(({ muscle, sets }) => {
        const below = sets < WEEKLY_SETS_REFERENCE && muscle !== 'Outros';
        return (
          <View key={muscle} accessible accessibilityLabel={`${muscle}: ${sets} séries${below ? ', abaixo de 10' : ''}`} className="gap-1.5">
            <View className="flex-row justify-between">
              <Text className="text-slate-50 text-sm font-semibold">{muscle}</Text>
              <Text className={`text-sm font-semibold tabular-nums ${below ? 'text-slate-400' : 'text-slate-50'}`}>
                {sets} {sets === 1 ? 'série' : 'séries'}
              </Text>
            </View>
            <View className="h-2 rounded-full bg-slate-800 overflow-hidden">
              <View className={`h-full rounded-full ${below ? 'bg-slate-500' : 'bg-blue-500'}`} style={{ width: `${(sets / scale) * 100}%` }} />
              <View className="absolute top-0 bottom-0 w-0.5 bg-slate-300" style={{ left: `${markPct}%` }} />
            </View>
          </View>
        );
      })}
      <Text className="text-slate-500 text-xs leading-4">
        A marca indica 10 séries por semana, faixa em que estudos mostram mais ganho de massa muscular.
      </Text>
    </View>
  );
};
