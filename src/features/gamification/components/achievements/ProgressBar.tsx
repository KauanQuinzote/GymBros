import React from 'react';
import { View } from 'react-native';

interface ProgressBarProps {
  /** 0 a 1. */
  ratio: number;
  color: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({ ratio, color }) => {
  const pct = Math.round(Math.max(0, Math.min(1, ratio)) * 100);
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: pct }}
      className="h-1.5 rounded-full bg-slate-800 overflow-hidden"
    >
      <View className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: color }} />
    </View>
  );
};
