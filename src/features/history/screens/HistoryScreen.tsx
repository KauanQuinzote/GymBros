import React, { useEffect, useState } from 'react';
import { View, ScrollView } from 'react-native';
import { ScreenTitle } from '../../../shared/components/ScreenTitle';
import { WorkoutSession } from '../../../shared/types';
import { useAuth } from '../../auth';
import { WorkoutAnalyticsRepository, weekSummary } from '../../workout';
import { AchievementsList } from '../components/AchievementsList';
import { SessionsHistoryList } from '../components/SessionsHistoryList';
import { WeekStatsTiles } from '../components/WeekStatsTiles';

type Summary = ReturnType<typeof weekSummary>;
const EMPTY: Summary = {
  current: { workouts: 0, tonnageKg: 0, minutes: 0 },
  previous: { workouts: 0, tonnageKg: 0, minutes: 0 },
};

export const HistoryScreen: React.FC = () => {
  const { activeProfile } = useAuth();
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [summary, setSummary] = useState<Summary>(EMPTY);

  useEffect(() => {
    if (!activeProfile) return;
    let alive = true;
    WorkoutAnalyticsRepository.load(activeProfile.id)
      .then((data) => {
        if (!alive) return;
        const sorted = [...data.sessions].sort((a, b) => b.session.started_at.localeCompare(a.session.started_at));
        setSessions(sorted.map((d) => d.session));
        setSummary(weekSummary(data.sessions, new Date()));
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [activeProfile?.id]);

  return (
    <View className="flex-1 bg-slate-950">
      <ScreenTitle label="Esta semana" title="Conquistas" />
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <View className="w-full max-w-5xl mx-auto px-4 md:px-6 gap-5">
          <WeekStatsTiles current={summary.current} previous={summary.previous} />
          <AchievementsList activeProfile={activeProfile} />
          <SessionsHistoryList sessions={sessions} />
        </View>
      </ScrollView>
    </View>
  );
};
