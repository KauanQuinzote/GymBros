import React from 'react';
import { Modal, ScrollView, TouchableOpacity, View } from 'react-native';
import { X } from 'lucide-react-native';
import { Text } from '../../../../shared/components/ui';
import { TrackSummary } from '../../domain/achievements';
import { AchievementIcon } from './AchievementIcon';
import { CATEGORY_META, formatUnlockDate, progressText, tierLabel, tint } from './achievementTheme';
import { ProgressBar } from './ProgressBar';

interface AchievementTrackSheetProps {
  summary: TrackSummary | null;
  onClose: () => void;
}

/** Detalhe de uma trilha: cada nível com regra, recompensa, progresso e data do desbloqueio. */
export const AchievementTrackSheet: React.FC<AchievementTrackSheetProps> = ({ summary, onClose }) => {
  if (!summary) return null;
  const { track, tiers, hidden } = summary;
  const { color, label } = CATEGORY_META[track.category];
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 bg-slate-950/80 justify-end md:justify-center md:items-center">
        <View className="bg-slate-900 border border-slate-800 rounded-t-3xl md:rounded-3xl w-full md:max-w-md max-h-[85%] p-5 gap-4">
          <View className="flex-row items-center gap-3">
            <View className="w-12 h-12 rounded-2xl items-center justify-center" style={{ backgroundColor: tint(color) }}>
              <AchievementIcon name={hidden ? 'Lock' : track.icon_name} color={color} size={22} />
            </View>
            <View className="flex-1 min-w-0">
              <Text className="text-slate-400 text-[11px] font-semibold uppercase tracking-widest">{label}</Text>
              <Text accessibilityRole="header" className="text-slate-50 text-xl font-bold">{hidden ? '???' : track.name}</Text>
            </View>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Fechar" onPress={onClose} className="w-11 h-11 items-center justify-center">
              <X color="#94A3B8" size={22} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={{ gap: 10 }}>
            {hidden ? (
              <Text className="text-slate-400 text-[15px]">Conquista secreta. Continue treinando para descobrir.</Text>
            ) : (
              tiers.map((tier) => (
                <View key={tier.achievement.id} className="bg-slate-950/60 border border-slate-800 rounded-2xl p-3.5 gap-1.5">
                  <View className="flex-row items-center justify-between gap-2">
                    <Text className="text-slate-50 text-[15px] font-semibold flex-shrink" numberOfLines={1}>{tier.achievement.name}</Text>
                    <Text className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: tier.unlocked ? color : '#64748B' }}>
                      {tierLabel(tier, tiers.length)}
                    </Text>
                  </View>
                  <Text className="text-slate-400 text-[13px]">{tier.achievement.description}</Text>
                  {tier.unlocked ? (
                    <Text className="text-slate-500 text-[12px]">
                      Desbloqueada{tier.unlocked_at ? ` em ${formatUnlockDate(tier.unlocked_at)}` : ''} · +{tier.achievement.points_reward} pts
                    </Text>
                  ) : (
                    <View className="gap-1">
                      <ProgressBar ratio={tier.ratio} color={color} />
                      <Text className="text-slate-500 text-[12px] font-num tabular-nums">{progressText(tier)} · +{tier.achievement.points_reward} pts</Text>
                    </View>
                  )}
                </View>
              ))
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};
