import './global.css';
import './src/shared/utils/iconInterop';
import React, { useEffect, useState } from 'react';
import { View, TouchableOpacity, StatusBar, Platform } from 'react-native';
import { Text } from './src/shared/components/ui';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { AuthProvider, useAuth, ProfileSelectScreen, PasswordRecoveryGate } from './src/features/auth';
import { WorkoutProvider, useWorkout, ActiveWorkoutScreen, WorkoutsScreen } from './src/features/workout';
import { CommunityProvider } from './src/features/communities';
import { HomeScreen, DashboardScreen } from './src/features/dashboard';
import { useFonts } from 'expo-font';
import { FONT_ASSETS } from './src/shared/theme/typography';
import { BottomTabBar, BottomTabItem } from './src/shared/components/BottomTabBar';
import { HistoryScreen } from './src/features/history';
import { ChillingProvider, ChillingScreen, NudgeModal } from './src/features/chilling';
import { AchievementCelebrationHost } from './src/features/gamification';
import { Home, Dumbbell, Award, Flame, TrendingUp } from 'lucide-react-native';
import { NotificationPermissionGate } from './src/shared/components/NotificationPermissionGate';
import {
  NotificationService,
  resolveNotificationRoute,
} from './src/shared/services/notifications';

type TabType = 'home' | 'workout' | 'evolution' | 'chilling' | 'history';

const TAB_ITEMS: BottomTabItem<TabType>[] = [
  { key: 'home', label: 'Home', Icon: Home },
  { key: 'workout', label: 'Treinos', Icon: Dumbbell },
  { key: 'evolution', label: 'Evolução', Icon: TrendingUp },
  { key: 'chilling', label: 'Chilling', Icon: Flame },
  { key: 'history', label: 'Conquistas', Icon: Award },
];

const MainNavigation: React.FC = () => {
  const { activeProfile } = useAuth();
  const { activeSession, isSessionMinimized, partnerActiveSession } = useWorkout();
  const [activeTab, setActiveTab] = useState<TabType>('home');
  // A sessão vira null ao concluir; isto mantém a tela de treino até o resumo ser fechado.
  const [isFinishing, setIsFinishing] = useState(false);
  useEffect(() => setIsFinishing(false), [activeProfile?.id]);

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

  if (((activeSession && !isSessionMinimized) || isFinishing) && activeTab === 'workout') {
    return (
      <SafeAreaView className="flex-1 bg-slate-950">
        <NudgeModal onReplyPress={() => setActiveTab('chilling')} />
        <ActiveWorkoutScreen
          onFinishingChange={setIsFinishing}
          onFinish={() => { setIsFinishing(false); setActiveTab('home'); }}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-slate-950">
      <StatusBar barStyle="light-content" />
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

      <BottomTabBar
        items={TAB_ITEMS}
        active={activeTab}
        onChange={setActiveTab}
      />
    </SafeAreaView>
  );
};

export default function App() {
  // Inter + Barlow Semi Condensed (docs/DESIGN.md). Se falhar, segue com a fonte do sistema.
  const [fontsLoaded, fontError] = useFonts(FONT_ASSETS);
  if (!fontsLoaded && !fontError) {
    return <View style={{ flex: 1, backgroundColor: '#020617' }} />;
  }

  const appContent = (
    <SafeAreaProvider style={{ flex: 1, backgroundColor: '#0A0D14' }}>
      <AuthProvider>
        <CommunityProvider>
          <WorkoutProvider>
            <ChillingProvider>
              <NotificationPermissionGate />
              <PasswordRecoveryGate><MainNavigation /></PasswordRecoveryGate>
              {/* Fora da navegação: trocar de tela não pode perder a fila de celebrações. */}
              <AchievementCelebrationHost />
            </ChillingProvider>
          </WorkoutProvider>
        </CommunityProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );

  if (Platform.OS === 'web') {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: '#020617',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View
          style={{
            width: '100%',
            maxWidth: 430,
            height: '100%',
            maxHeight: 932,
            overflow: 'hidden',
          }}
        >
          {appContent}
        </View>
      </View>
    );
  }

  return appContent;
}
