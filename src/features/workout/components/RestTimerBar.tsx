import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Plus, RotateCcw } from 'lucide-react-native';
import { useWorkout } from '../context/WorkoutContext';
import { RestTimerRing } from './RestTimerRing';

const formatRestTime = (secs: number) => {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
};

const getStageColors = (secs: number) => {
  if (secs > 30) {
    return { start: '#30D158', stop: '#0A84FF', text: 'text-emerald-400' };
  }
  if (secs >= 10) {
    return { start: '#FF9F0A', stop: '#FFD60A', text: 'text-amber-400' };
  }
  return { start: '#FF453A', stop: '#FF9F0A', text: 'text-rose-500' };
};

export const RestTimerBar: React.FC = () => {
  const { restTimerSeconds, isTimerRunning, startRestTimer } = useWorkout();
  const [initialDuration, setInitialDuration] = useState(60);

  useEffect(() => {
    if (restTimerSeconds > initialDuration) {
      setInitialDuration(restTimerSeconds);
    }
  }, [restTimerSeconds, initialDuration]);

  if (!isTimerRunning && restTimerSeconds === 0) return null;

  const maxSecs = Math.max(initialDuration, restTimerSeconds, 1);
  const progress = restTimerSeconds / maxSecs;
  const colors = getStageColors(restTimerSeconds);

  return (
    <View className="flex-row items-center justify-between bg-slate-900 p-4 rounded-3xl mx-4 md:mx-6 mt-4 border border-slate-800 gap-2">
      <View className="flex-row items-center gap-4 min-w-0 flex-1">
        <RestTimerRing progress={progress} startColor={colors.start} stopColor={colors.stop} />
        <View className="min-w-0">
          <Text className="text-slate-400 text-xs font-semibold">Descanso Ativo</Text>
          <Text className={`text-2xl font-extrabold tracking-tight tabular-nums ${colors.text}`}>
            {formatRestTime(restTimerSeconds)}
          </Text>
        </View>
      </View>

      <View className="flex-row items-center gap-2">
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Adicionar 30 segundos"
          className="flex-row items-center bg-slate-800 hover:bg-slate-700 px-4 min-h-[44px] rounded-xl gap-2 transition-all duration-300"
          onPress={() => {
            const nextTime = restTimerSeconds + 30;
            setInitialDuration(Math.max(initialDuration, nextTime));
            startRestTimer(nextTime);
          }}
          activeOpacity={0.7}
        >
          <Plus className="text-slate-50" size={14} />
          <Text className="text-white text-xs font-bold tabular-nums">+30s</Text>
        </TouchableOpacity>

        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Reiniciar descanso"
          className="bg-slate-800 hover:bg-slate-700 min-h-[44px] min-w-[44px] items-center justify-center rounded-xl transition-all duration-300"
          onPress={() => {
            setInitialDuration(60);
            startRestTimer(60);
          }}
          activeOpacity={0.7}
        >
          <RotateCcw className="text-slate-400" size={16} />
        </TouchableOpacity>
      </View>
    </View>
  );
};
