import React from 'react';
import {
  Award, CalendarCheck, CalendarRange, Dumbbell, Flame, Footprints, HeartPulse, Layers, Lock,
  MessageCircle, Moon, Repeat, Route, Shield, Sun, Sunrise, Timer, TrendingDown, Trophy, Users, Weight, Zap,
} from 'lucide-react-native';

const ICONS: Record<string, typeof Award> = {
  Award, CalendarCheck, CalendarRange, Dumbbell, Flame, Footprints, HeartPulse, Layers, Lock,
  MessageCircle, Moon, Repeat, Route, Shield, Sun, Sunrise, Timer, TrendingDown, Trophy, Users, Weight, Zap,
};

interface AchievementIconProps {
  name: string;
  color: string;
  size?: number;
}

/** Ícone vetorial da conquista pelo nome do catálogo; cai para Award se o nome for desconhecido. */
export const AchievementIcon: React.FC<AchievementIconProps> = ({ name, color, size = 20 }) => {
  const Icon = ICONS[name] ?? Award;
  return <Icon color={color} size={size} />;
};
