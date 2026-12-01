import './global.css';
import './src/shared/utils/iconInterop';
import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StatusBar } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { AuthProvider, useAuth, ProfileSelectScreen } from './src/features/auth';
import { WorkoutProvider, useWorkout, ActiveWorkoutScreen, WorkoutsScreen } from './src/features/workout';
import { CommunityProvider } from './src/features/communities';
import { HomeScreen, DashboardScreen } from './src/features/dashboard';
import { HistoryScreen } from './src/features/history';
import { ChillingProvider, ChillingScreen, NudgeModal } from './src/features/chilling';
import { Home, Dumbbell, Award, Flame, TrendingUp } from 'lucide-react-native';
import { NotificationPermissionGate } from './src/shared/components/NotificationPermissionGate';
import {
  NotificationService,
  resolveNotificationRoute,
} from './src/shared/services/notifications';

type TabType = 'home' | 'workout' | 'evolution' | 'chilling' | 'history';

const MainNavigation: React.FC = () => {
  const { activeProfile } = useAuth();
  const { activeSession, isSessionMinimized, partnerActiveSession } = useWorkout();
  const [activeTab, setActiveTab] = useState<TabType>('home');

  useEffect(() => {
    if (!NotificationService.registerResponseHandler) return;
    return NotificationService.registerResponseHandler((payload) => {
      const route = resolveNotificationRoute(payload, partnerActiveSession);
      setActiveTab(route === 'WORKOUT_STATUS' || route === 'WORKOUTS' ? 'workout' : 'home');
    });
  }, [partnerActiveSession]);

  if (!activeProfile) {
    return <ProfileSelectScreen />;
  }

  if (activeSession && !isSessionMinimized && activeTab === 'workout') {
    return (
      <SafeAreaView className="flex-1 bg-slate-950">
        <NudgeModal onReplyPress={() => setActiveTab('chilling')} />
        <ActiveWorkoutScreen onFinish={() => setActiveTab('home')} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-slate-950">
      <StatusBar barStyle="light-content" backgroundColor="#0A0D14" />
      <NudgeModal onReplyPress={() => setActiveTab('chilling')} />

      {/* Main Content Area */}
      <View className="flex-1">
        {activeTab === 'home' && (
          <HomeScreen
            onNavigateToWorkout={() => setActiveTab('workout')}
            onNavigateToHistory={() => setActiveTab('history')}
            onNavigateToChilling={() => setActiveTab('chilling')}
          />
        )}
        {activeTab === 'workout' && (
          <WorkoutsScreen onStartWorkout={() => setActiveTab('workout')} />
        )}
        {activeTab === 'evolution' && <DashboardScreen onNavigateToWorkout={() => setActiveTab('workout')} />}
        {activeTab === 'chilling' && <ChillingScreen />}
        {activeTab === 'history' && <HistoryScreen />}
      </View>

      {/* Bottom Navigation Bar (5 Tabs) */}
      <View className="bg-slate-900 border-t border-slate-800 py-2 px-2">
        <View className="w-full max-w-5xl mx-auto flex-row justify-around">
          <TouchableOpacity
            className={`flex-1 items-center justify-center min-h-[44px] min-w-[44px] py-2 px-1 rounded-xl transition-all duration-300 ${activeTab === 'home' ? 'bg-slate-950' : 'hover:bg-slate-800'}`}
            onPress={() => setActiveTab('home')}
            activeOpacity={0.7}
          >
            <Home color={activeTab === 'home' ? '#0A84FF' : '#64748B'} size={18} />
            <Text className={`text-[10px] font-semibold mt-1 ${activeTab === 'home' ? 'text-blue-500 font-bold' : 'text-slate-400'}`}>
              Home
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            className={`flex-1 items-center justify-center min-h-[44px] min-w-[44px] py-2 px-1 rounded-xl transition-all duration-300 ${activeTab === 'workout' ? 'bg-slate-950' : 'hover:bg-slate-800'}`}
            onPress={() => setActiveTab('workout')}
            activeOpacity={0.7}
          >
            <View className={activeSession ? 'border-2 border-emerald-500 rounded-xl p-0.5' : ''}>
              <Dumbbell color={activeTab === 'workout' ? '#0A84FF' : '#64748B'} size={18} />
            </View>
            <Text className={`text-[10px] font-semibold mt-1 ${activeTab === 'workout' ? 'text-blue-500 font-bold' : 'text-slate-400'}`}>
              {activeSession ? 'Em Treino' : 'Treinos'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            accessibilityRole="button"
            className={`flex-1 items-center justify-center min-h-[44px] min-w-[44px] py-2 px-1 rounded-xl transition-all duration-300 ${activeTab === 'evolution' ? 'bg-slate-950' : 'hover:bg-slate-800'}`}
            onPress={() => setActiveTab('evolution')}
            activeOpacity={0.7}
          >
            <TrendingUp color={activeTab === 'evolution' ? '#0A84FF' : '#64748B'} size={18} />
            <Text className={`text-[10px] font-semibold mt-1 ${activeTab === 'evolution' ? 'text-blue-500 font-bold' : 'text-slate-400'}`}>
              Evolução
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            className={`flex-1 items-center justify-center min-h-[44px] min-w-[44px] py-2 px-1 rounded-xl transition-all duration-300 ${activeTab === 'chilling' ? 'bg-slate-950' : 'hover:bg-slate-800'}`}
            onPress={() => setActiveTab('chilling')}
            activeOpacity={0.7}
          >
            <Flame color={activeTab === 'chilling' ? '#FF453A' : '#64748B'} size={18} />
            <Text className={`text-[10px] font-semibold mt-1 ${activeTab === 'chilling' ? 'text-rose-500 font-bold' : 'text-slate-400'}`}>
              Chilling
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            className={`flex-1 items-center justify-center min-h-[44px] min-w-[44px] py-2 px-1 rounded-xl transition-all duration-300 ${activeTab === 'history' ? 'bg-slate-950' : 'hover:bg-slate-800'}`}
            onPress={() => setActiveTab('history')}
            activeOpacity={0.7}
          >
            <Award color={activeTab === 'history' ? '#0A84FF' : '#64748B'} size={18} />
            <Text className={`text-[10px] font-semibold mt-1 ${activeTab === 'history' ? 'text-blue-500 font-bold' : 'text-slate-400'}`}>
              Conquistas
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

export default function App() {
  return (
    <SafeAreaProvider style={{ flex: 1, backgroundColor: '#0A0D14' }}>
      <AuthProvider>
        <CommunityProvider>
          <WorkoutProvider>
            <ChillingProvider>
              <NotificationPermissionGate />
              <MainNavigation />
            </ChillingProvider>
          </WorkoutProvider>
        </CommunityProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
