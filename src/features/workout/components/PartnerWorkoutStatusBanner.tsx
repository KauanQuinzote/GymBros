import React from 'react';
import { View } from 'react-native';
import { Text } from '../../../shared/components/ui';
import { WorkoutSession } from '../../../shared/types';

interface PartnerWorkoutStatusBannerProps {
  session: WorkoutSession;
  broName: string;
}

export const PartnerWorkoutStatusBanner: React.FC<PartnerWorkoutStatusBannerProps> = ({
  session,
  broName,
}) => (
  <View className="mx-4 md:mx-6 mt-4 bg-slate-900 border border-emerald-500/40 rounded-3xl p-4">
    <Text className="text-emerald-400 text-xs font-semibold uppercase tracking-wide">
      Treino do Bro
    </Text>
    <Text className="text-slate-50 text-base font-bold mt-1">
      {broName} esta treinando
    </Text>
    <Text className="text-slate-400 text-sm mt-1">
      {session.routine_name}
    </Text>
  </View>
);
