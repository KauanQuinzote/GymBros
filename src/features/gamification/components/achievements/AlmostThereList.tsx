import React from 'react';
import { View } from 'react-native';
import { Text } from '../../../../shared/components/ui';
import { SectionHeader } from '../../../../shared/components/SectionHeader';
import { AchievementStatus } from '../../domain/achievements';
import { AchievementIcon } from './AchievementIcon';
import { CATEGORY_META, progressText, tint } from './achievementTheme';
import { ProgressBar } from './ProgressBar';

interface AlmostThereListProps {
  items: AchievementStatus[];
}

/** As próximas conquistas mais perto de desbloquear. */
export const AlmostThereList: React.FC<AlmostThereListProps> = ({ items }) => {
  if (items.length === 0) return null;
  return (
    <View>
      <SectionHeader title="Quase lá" />
      <View className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden">
        {items.map((item, idx) => {
          const { color } = CATEGORY_META[item.achievement.category];
          return (
            <View
              key={item.achievement.id}
              className={`flex-row items-center gap-3 px-4 py-3.5 ${idx < items.length - 1 ? 'border-b border-slate-800' : ''}`}
            >
              <View className="w-10 h-10 rounded-xl items-center justify-center" style={{ backgroundColor: tint(color) }}>
                <AchievementIcon name={item.achievement.icon_name} color={color} size={18} />
              </View>
              <View className="flex-1 min-w-0 gap-1">
                <View className="flex-row items-baseline justify-between gap-2">
                  <Text className="text-slate-50 text-[15px] font-semibold flex-shrink" numberOfLines={1}>
                    {item.achievement.name}
                  </Text>
                  <Text className="text-slate-400 text-[13px] font-num tabular-nums">{progressText(item)}</Text>
                </View>
                <Text className="text-slate-400 text-[13px]" numberOfLines={1}>{item.achievement.description}</Text>
                <ProgressBar ratio={item.ratio} color={color} />
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
};
