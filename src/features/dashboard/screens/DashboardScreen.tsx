import React, { useState } from 'react';
import { View, ScrollView } from 'react-native';
import { ScreenTitle } from '../../../shared/components/ScreenTitle';
import { EvolutionModeToggle, EvolutionMode } from '../components/evolution/EvolutionModeToggle';
import { EvolutionProgressView } from '../components/EvolutionProgressView';
import { ComparisonView } from '../components/comparison/ComparisonView';

interface DashboardScreenProps {
  onNavigateToWorkout?: () => void;
  now?: Date;
}

/** Evolução: o próprio progresso ou a comparação com o grupo e com o app. */
export const DashboardScreen: React.FC<DashboardScreenProps> = ({ onNavigateToWorkout, now }) => {
  const [mode, setMode] = useState<EvolutionMode>('progress');

  return (
    <View className="flex-1 bg-slate-950">
      <ScreenTitle label="Seu progresso" title="Evolução" />
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <View className="w-full max-w-3xl mx-auto px-4 md:px-6 pt-1 gap-5">
          <EvolutionModeToggle value={mode} onChange={setMode} />
          {mode === 'progress' ? (
            <EvolutionProgressView onNavigateToWorkout={onNavigateToWorkout} now={now} />
          ) : (
            <ComparisonView now={now} />
          )}
        </View>
      </ScrollView>
    </View>
  );
};
