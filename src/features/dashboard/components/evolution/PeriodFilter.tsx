import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Text } from '../../../../shared/components/ui';
import { ANALYTICS_PERIODS, AnalyticsPeriod } from '../../../workout';

interface PeriodFilterProps {
  value: AnalyticsPeriod;
  onChange: (period: AnalyticsPeriod) => void;
}

export const PeriodFilter: React.FC<PeriodFilterProps> = ({ value, onChange }) => (
  <View accessibilityRole="tablist" accessibilityLabel="Período" className="flex-row bg-slate-900 border border-slate-800 rounded-xl p-1">
    {ANALYTICS_PERIODS.map((p) => {
      const active = p.value === value;
      return (
        <TouchableOpacity
          key={p.value}
          accessibilityRole="tab"
          accessibilityState={{ selected: active }}
          className={`flex-1 min-h-[36px] rounded-lg items-center justify-center ${active ? 'bg-slate-50' : ''}`}
          onPress={() => onChange(p.value)}
        >
          <Text className={`text-sm font-semibold tabular-nums ${active ? 'text-slate-950' : 'text-slate-400'}`}>{p.label}</Text>
        </TouchableOpacity>
      );
    })}
  </View>
);
