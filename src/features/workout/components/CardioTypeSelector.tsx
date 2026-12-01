import React from 'react';
import { ScrollView, TouchableOpacity } from 'react-native';
import { Text } from '../../../shared/components/ui';
import { Activity, Bike, Footprints, Timer, TrendingUp } from 'lucide-react-native';
import { CardioModality } from '../../../shared/types';
import { CardioIconName, CardioMetricFactory } from '../domain/cardio';

const ICONS: Record<CardioIconName, React.ComponentType<{ className?: string; size?: number }>> = {
  Activity, Bike, Footprints, Timer, TrendingUp,
};

interface CardioTypeSelectorProps {
  value: CardioModality;
  onChange: (modality: CardioModality) => void;
}

/** Chips minimalistas para escolher a modalidade de cardio. */
export const CardioTypeSelector: React.FC<CardioTypeSelectorProps> = ({ value, onChange }) => (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
    {CardioMetricFactory.all().map(({ modality, label, iconName }) => {
      const active = modality === value;
      const Icon = ICONS[iconName];
      return (
        <TouchableOpacity
          key={modality}
          accessibilityRole="button"
          accessibilityState={{ selected: active }}
          accessibilityLabel={`Modalidade ${label}`}
          className={`min-h-[44px] flex-row items-center gap-2 px-4 rounded-2xl border ${
            active ? 'bg-emerald-400/15 border-emerald-400' : 'bg-slate-950 border-slate-800'
          }`}
          onPress={() => onChange(modality)}
          activeOpacity={0.8}
        >
          <Icon className={active ? 'text-emerald-400' : 'text-slate-400'} size={16} />
          <Text className={`text-xs font-semibold ${active ? 'text-emerald-400' : 'text-slate-300'}`}>{label}</Text>
        </TouchableOpacity>
      );
    })}
  </ScrollView>
);
