import React, { useEffect, useState } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Text } from '../../../shared/components/ui';
import { RotateCcw } from 'lucide-react-native';
import { useWorkout } from '../context/WorkoutContext';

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
    <View className="bg-slate-900 border-t border-slate-800 px-4 pt-3 pb-5">
      <View className="flex-row items-center gap-2.5 w-full max-w-5xl mx-auto">
        {[-15, 15].map((delta) => {
          const button = (
            <TouchableOpacity
              key={delta}
              accessibilityRole="button"
              accessibilityLabel={delta < 0 ? 'Menos 15 segundos' : 'Mais 15 segundos'}
              className="bg-slate-800 hover:bg-slate-700 px-3 min-h-[44px] min-w-[48px] items-center justify-center rounded-xl"
              onPress={() => {
                const nextTime = Math.max(restTimerSeconds + delta, 0);
                setInitialDuration(Math.max(initialDuration, nextTime));
                startRestTimer(nextTime);
              }}
              activeOpacity={0.7}
            >
              <Text className="text-slate-50 text-base font-num tabular-nums">{delta < 0 ? '−15' : '+15'}</Text>
            </TouchableOpacity>
          );
          if (delta > 0) return button;
          return (
            <React.Fragment key="center">
              {button}
              <View className="flex-1 min-w-0 gap-1.5">
                <View className="flex-row items-baseline justify-between">
                  <Text className="text-slate-400 text-[11px] font-semibold uppercase tracking-widest">Descanso</Text>
                  <Text className={`text-[26px] leading-7 font-num tabular-nums ${colors.text}`}>{formatRestTime(restTimerSeconds)}</Text>
                </View>
                <View className="h-1 rounded-full bg-slate-800 overflow-hidden">
                  <View
                    testID="rest-timer-progress"
                    {...({ dataSet: { color: colors.start } } as object)}
                    style={{ width: `${Math.round(progress * 100)}%`, backgroundColor: colors.start }}
                    className="h-full rounded-full"
                  />
                </View>
              </View>
            </React.Fragment>
          );
        })}

        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Reiniciar descanso"
          className="bg-slate-800 hover:bg-slate-700 min-h-[44px] min-w-[44px] items-center justify-center rounded-xl"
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
