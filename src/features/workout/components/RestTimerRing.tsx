import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { Timer } from 'lucide-react-native';

interface RestTimerRingProps {
  progress: number;
  startColor: string;
  stopColor: string;
}

export const RestTimerRing: React.FC<RestTimerRingProps> = ({
  progress,
  startColor,
  stopColor,
}) => {
  const radius = 26;
  const strokeWidth = 4;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(1, Math.max(0, progress));
  const strokeDashoffset = circumference * (1 - clamped);

  return (
    <View className="relative w-16 h-16 justify-center items-center">
      <Svg width={64} height={64} style={{ transform: [{ rotate: '-90deg' }] }}>
        <Defs>
          <LinearGradient id="timerGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor={startColor} />
            <Stop offset="100%" stopColor={stopColor} />
          </LinearGradient>
        </Defs>

        <Circle
          cx={32}
          cy={32}
          r={radius}
          stroke="#262F42"
          strokeWidth={strokeWidth}
          fill="transparent"
        />

        <Circle
          cx={32}
          cy={32}
          r={radius}
          stroke="url(#timerGradient)"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          fill="transparent"
        />
      </Svg>

      <View className="absolute inset-0 justify-center items-center">
        <Timer color={startColor} size={18} />
      </View>
    </View>
  );
};
