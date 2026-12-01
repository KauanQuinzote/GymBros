import React, { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Text } from '../../../../shared/components/ui';
import { SectionHeader } from '../../../../shared/components/SectionHeader';
import { useAchievements } from '../../hooks/useAchievements';
import { AchievementCategoryTabs, CategoryFilter } from './AchievementCategoryTabs';
import { AchievementsOverview } from './AchievementsOverview';
import { AchievementTrackCard } from './AchievementTrackCard';
import { AchievementTrackSheet } from './AchievementTrackSheet';
import { AlmostThereList } from './AlmostThereList';

/** Seção de conquistas da aba Conquistas: orquestra topo, "Quase lá", filtro, trilhas e detalhe. */
export const AchievementsPanel: React.FC = () => {
  const { summary, baselineCount } = useAchievements();
  const [filter, setFilter] = useState<CategoryFilter>('all');
  const [selectedTrack, setSelectedTrack] = useState<string | null>(null);

  if (!summary) {
    return <ActivityIndicator accessibilityLabel="Carregando conquistas" color="#94A3B8" />;
  }
  const tracks = summary.tracks.filter((t) => filter === 'all' || t.track.category === filter);
  const selected = summary.tracks.find((t) => t.track.id === selectedTrack) ?? null;

  return (
    <View className="gap-5">
      <AchievementsOverview summary={summary} />
      {baselineCount > 0 && (
        <View className="bg-amber-400/10 border border-amber-400/30 rounded-2xl px-4 py-3">
          <Text className="text-amber-300 text-[13px]">
            Pelo seu histórico, você já tinha {baselineCount} {baselineCount === 1 ? 'conquista' : 'conquistas'}. As próximas valem Bro Points.
          </Text>
        </View>
      )}
      <AlmostThereList items={summary.almostThere} />
      <View>
        <SectionHeader title={`Trilhas · ${summary.unlockedCount} de ${summary.total}`} />
        <AchievementCategoryTabs value={filter} onChange={setFilter} />
        <View className="flex-row flex-wrap gap-3 mt-3">
          {tracks.map((t) => (
            <AchievementTrackCard key={t.track.id} summary={t} onPress={() => setSelectedTrack(t.track.id)} />
          ))}
        </View>
      </View>
      <AchievementTrackSheet summary={selected} onClose={() => setSelectedTrack(null)} />
    </View>
  );
};
