import React from 'react';
import { View } from 'react-native';
import { Text } from '../../../../shared/components/ui';
import { WeekDayState } from '../../../workout';

interface WeekStreakCardProps {
  streak: number;
  days: { label: string; state: WeekDayState }[];
}

const BOX: Record<WeekDayState, string> = {
  done: 'bg-orange-500',
  today: 'border-[1.5px] border-dashed border-orange-500',
  missed: 'bg-slate-800',
  future: 'bg-slate-800',
};

/** Sequência em casas por dia (nunca anéis), com o streak em destaque. */
export const WeekStreakCard: React.FC<WeekStreakCardProps> = ({ streak, days }) => {
  const trainedToday = days.some((d) => d.state === 'done') && !days.some((d) => d.state === 'today');
  return (
    <View className="bg-slate-900 border border-slate-800 rounded-3xl p-4 gap-3.5">
      <View className="flex-row items-end justify-between">
        <View className="gap-1">
          <Text className="text-slate-400 text-[11px] font-semibold uppercase tracking-widest">Sequência</Text>
          <Text className="text-slate-400 text-[13px]">{trainedToday ? 'Treino de hoje feito' : 'Treine hoje para manter'}</Text>
        </View>
        <Text accessibilityLabel={`${streak} dias seguidos`} className="text-orange-400 text-[34px] leading-9 font-num">
          {streak}
          <Text className="text-slate-400 text-[13px] font-medium"> {streak === 1 ? 'dia' : 'dias'}</Text>
        </Text>
      </View>
      <View className="flex-row gap-1.5">
        {days.map((d, i) => (
          <View key={i} testID={`week-day-${d.state}`} className="flex-1 items-center gap-1.5">
            <View className={`w-full h-[30px] rounded-lg ${BOX[d.state]}`} />
            <Text className={`text-[11px] ${d.state === 'today' ? 'text-slate-50 font-bold' : 'text-slate-400 font-semibold'}`}>{d.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
};
