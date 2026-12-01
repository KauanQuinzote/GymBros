import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Text } from '../../../shared/components/ui';
import { Play } from 'lucide-react-native';
import { WorkoutSession } from '../../../shared/types';

interface ActiveSessionResumeBannerProps {
  session: WorkoutSession;
  onResume: () => void;
}

export const ActiveSessionResumeBanner: React.FC<ActiveSessionResumeBannerProps> = ({
  session,
  onResume,
}) => {
  return (
    <View className="mx-4 md:mx-6 mt-4 bg-slate-900 border border-emerald-500/40 rounded-3xl p-4 flex-row items-center justify-between gap-4">
      <View className="flex-1 min-w-0">
        <View className="flex-row items-center gap-2">
          <View className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
          <Text className="text-emerald-400 text-xs font-semibold uppercase tracking-wide">
            Treino em andamento
          </Text>
        </View>
        <Text className="text-slate-50 text-base font-bold mt-1" numberOfLines={1}>
          {session.routine_name}
        </Text>
        <Text
          className="text-amber-400 text-xs font-semibold mt-0.5 tabular-nums"
          style={{ fontVariant: ['tabular-nums'] }}
        >
          {session.bro_points_earned} pts
        </Text>
      </View>

      <TouchableOpacity
        className="bg-emerald-500 hover:bg-emerald-400 focus:ring-2 focus:ring-emerald-300 rounded-2xl min-h-[44px] px-4 flex-row items-center justify-center gap-2 transition-all duration-300"
        onPress={onResume}
        activeOpacity={0.85}
      >
        <Play className="text-slate-950" size={16} />
        <Text className="text-slate-950 font-bold text-sm">Retomar</Text>
      </TouchableOpacity>
    </View>
  );
};
