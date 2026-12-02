import React from 'react';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Text } from '../../../../shared/components/ui';
import { AchievementsSummary } from '../../domain/achievements';
import { ProgressBar } from './ProgressBar';

const SIZE = 88;
const STROKE = 8;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

interface AchievementsOverviewProps {
  summary: AchievementsSummary;
}

/** Topo da aba: anel de conquistas desbloqueadas, nível do bro e pontos para o próximo nível. */
export const AchievementsOverview: React.FC<AchievementsOverviewProps> = ({ summary }) => {
  const ratio = summary.total ? summary.unlockedCount / summary.total : 0;
  const { level, intoLevel, perLevel } = summary.level;
  return (
    <View className="bg-slate-900 border border-slate-800 rounded-3xl p-5 flex-row items-center gap-5">
      <View style={{ width: SIZE, height: SIZE }} className="items-center justify-center">
        <Svg width={SIZE} height={SIZE} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
          <Circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} stroke="#1E293B" strokeWidth={STROKE} fill="none" />
          <Circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            stroke="#FFD60A"
            strokeWidth={STROKE}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
            strokeDashoffset={CIRCUMFERENCE * (1 - ratio)}
          />
        </Svg>
        <Text className="text-slate-50 text-2xl font-num font-semibold tabular-nums">{summary.unlockedCount}</Text>
        <Text className="text-slate-500 text-[11px] font-num tabular-nums">de {summary.total}</Text>
      </View>
      <View className="flex-1 min-w-0 gap-1.5">
        <Text className="text-slate-400 text-[11px] font-semibold uppercase tracking-widest">Seu nível</Text>
        <Text accessibilityRole="header" className="text-slate-50 text-[28px] leading-8 font-bold">
          Nível <Text className="font-num font-semibold">{level}</Text>
        </Text>
        <ProgressBar ratio={intoLevel / perLevel} color="#FFD60A" />
        <Text className="text-slate-400 text-[13px]">
          <Text className="font-num text-slate-300">{perLevel - intoLevel}</Text> pts de conquista para o nível {level + 1}
        </Text>
      </View>
    </View>
  );
};
