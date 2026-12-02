import React from 'react';
import { TouchableOpacity, View } from 'react-native';
import { Text } from '../../../../shared/components/ui';
import { TrackSummary } from '../../domain/achievements';
import { AchievementIcon } from './AchievementIcon';
import { CATEGORY_META, progressText, tierLabel, tint } from './achievementTheme';
import { ProgressBar } from './ProgressBar';

interface AchievementTrackCardProps {
  summary: TrackSummary;
  onPress: () => void;
}

/** Cartão de uma trilha: nível atual, pontos de nível e progresso até a próxima meta. */
export const AchievementTrackCard: React.FC<AchievementTrackCardProps> = ({ summary, onPress }) => {
  const { track, current, next, tiers, unlockedTiers, completed, hidden } = summary;
  const color = unlockedTiers > 0 ? CATEGORY_META[track.category].color : '#64748B';
  const title = hidden ? '???' : track.name;
  const subtitle = hidden
    ? 'Conquista secreta'
    : current
      ? `${tierLabel(current, tiers.length)} · ${current.achievement.name}`
      : 'Ainda bloqueada';

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${subtitle}`}
      onPress={onPress}
      activeOpacity={0.85}
      className="flex-1 min-w-[160px] bg-slate-900 border border-slate-800 rounded-3xl p-4 gap-3"
    >
      <View className="flex-row items-center justify-between">
        <View className="w-11 h-11 rounded-2xl items-center justify-center" style={{ backgroundColor: tint(color) }}>
          <AchievementIcon name={hidden ? 'Lock' : track.icon_name} color={color} />
        </View>
        {tiers.length > 1 && (
          <View className="flex-row gap-1" accessibilityLabel={`${unlockedTiers} de ${tiers.length} níveis`}>
            {tiers.map((tier) => (
              <View key={tier.achievement.id} className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: tier.unlocked ? color : '#334155' }} />
            ))}
          </View>
        )}
      </View>
      <View className="gap-0.5">
        <Text className="text-slate-50 text-[15px] font-semibold" numberOfLines={1}>{title}</Text>
        <Text className="text-slate-400 text-[13px]" numberOfLines={1}>{subtitle}</Text>
      </View>
      {completed ? (
        <Text className="text-[11px] font-semibold uppercase tracking-widest" style={{ color }}>Trilha completa</Text>
      ) : next && !hidden ? (
        <View className="gap-1.5">
          <ProgressBar ratio={next.ratio} color={CATEGORY_META[track.category].color} />
          <Text className="text-slate-500 text-[12px] font-num tabular-nums">{progressText(next)}</Text>
        </View>
      ) : null}
    </TouchableOpacity>
  );
};
