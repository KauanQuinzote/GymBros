import React from 'react';
import { View, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Text } from '../../../shared/components/ui';
import { HeaderBar } from '../../../shared/components/HeaderBar';
import { SectionHeader } from '../../../shared/components/SectionHeader';
import { useEvolutionDashboard } from '../hooks/useEvolutionDashboard';
import { PeriodFilter } from '../components/evolution/PeriodFilter';
import { EvolutionKpis } from '../components/evolution/EvolutionKpis';
import { ProgressionCard } from '../components/evolution/ProgressionCard';
import { RecordsList } from '../components/evolution/RecordsList';
import { ConsistencyCard } from '../components/evolution/ConsistencyCard';
import { MuscleSetsCard } from '../components/evolution/MuscleSetsCard';

interface DashboardScreenProps {
  onNavigateToWorkout?: () => void;
  now?: Date;
}

/** Evolução: responde "estou ficando mais forte?" e "estou treinando o suficiente?". */
export const DashboardScreen: React.FC<DashboardScreenProps> = ({ onNavigateToWorkout, now }) => {
  const d = useEvolutionDashboard(now);

  return (
    <View className="flex-1 bg-slate-950">
      <HeaderBar />
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <View className="w-full max-w-3xl mx-auto px-4 md:px-6 pt-5 gap-5">
          <View className="gap-3">
            <Text accessibilityRole="header" className="text-slate-50 text-3xl font-bold tracking-tight">Evolução</Text>
            <PeriodFilter value={d.period} onChange={d.setPeriod} />
          </View>

          {d.isLoading && <ActivityIndicator color="#3B82F6" />}

          {!d.isLoading && d.isEmpty && (
            <View className="bg-slate-900 border border-slate-800 rounded-3xl p-5 gap-3">
              <Text className="text-slate-50 text-base font-semibold">Sua evolução aparece aqui</Text>
              <Text className="text-slate-400 text-sm leading-5">Conclua um treino para ver volume, frequência e recordes.</Text>
              {onNavigateToWorkout && (
                <TouchableOpacity accessibilityRole="button" className="bg-blue-600 min-h-[44px] rounded-2xl items-center justify-center" onPress={onNavigateToWorkout}>
                  <Text className="text-white font-semibold text-sm">Ir para Treinos</Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {!d.isLoading && !d.isEmpty && (
            <>
              <EvolutionKpis workouts={d.current.workouts} tonnageKg={d.current.tonnageKg} prCount={d.prCount} previous={d.previous} />
              <View>
                <SectionHeader title="Força" />
                <ProgressionCard exercises={d.exercises} exercise={d.exercise} series={d.series} status={d.status} onSelectExercise={d.selectExercise} />
              </View>
              <View>
                <SectionHeader title="Recordes recentes" />
                <RecordsList records={d.records} />
              </View>
              <View>
                <SectionHeader title="Constância" />
                <ConsistencyCard unit={d.frequency.unit} buckets={d.frequency.buckets} average={d.frequency.average} />
              </View>
              <View>
                <SectionHeader title="Séries por músculo · 7 dias" />
                <MuscleSetsCard items={d.muscleSets} />
              </View>
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
};
