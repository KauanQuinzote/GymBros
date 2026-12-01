import React from 'react';
import { View, ScrollView } from 'react-native';
import { useAuth } from '../../auth/context/AuthContext';
import { useWorkout } from '../../workout/context/WorkoutContext';
import { NeonBroPresenceWidget } from '../../gamification';
import { CommunityEmptyState, scopeToCommunity, useCommunity } from '../../communities';
import { ActiveWorkoutBanner } from '../components/ActiveWorkoutBanner';
import { LeaderboardCard } from '../components/LeaderboardCard';
import { QuickRoutinesList } from '../components/QuickRoutinesList';
import { HomeHeader } from '../components/home/HomeHeader';
import { WeekStreakCard } from '../components/home/WeekStreakCard';
import { useWeekActivity } from '../hooks/useWeekActivity';

interface HomeScreenProps {
  onNavigateToWorkout: () => void;
  onNavigateToHistory: () => void;
  onNavigateToChilling?: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({ onNavigateToWorkout, onNavigateToChilling }) => {
  const { activeProfile, profiles, onlineBros, logout } = useAuth();
  const { activeSession, routines, startWorkout } = useWorkout();
  const { memberIds } = useCommunity();
  const weekDays = useWeekActivity(activeProfile?.id, activeSession?.id);

  if (!activeProfile) return null;

  const communityProfiles = scopeToCommunity(profiles, memberIds ?? null, (p) => p.id);
  const onlineIds = (onlineBros ?? []).map((b) => b.user_id);

  return (
    <View className="flex-1 bg-slate-950">
      <HomeHeader profile={activeProfile} onLogout={logout} />
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <View className="w-full max-w-5xl mx-auto px-4 md:px-6 pt-3 gap-5">
          {activeSession && <ActiveWorkoutBanner session={activeSession} onNavigate={onNavigateToWorkout} />}
          <WeekStreakCard streak={activeProfile.streak} days={weekDays} />
          <QuickRoutinesList
            routines={routines}
            onSeeAll={onNavigateToWorkout}
            onStartRoutine={async (routine) => {
              await startWorkout(routine);
              onNavigateToWorkout();
            }}
          />
          <CommunityEmptyState />
          <LeaderboardCard profiles={communityProfiles} activeProfile={activeProfile} onlineIds={onlineIds} />
        </View>
        <NeonBroPresenceWidget onNavigateToChilling={onNavigateToChilling} />
      </ScrollView>
    </View>
  );
};
