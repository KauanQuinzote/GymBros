import React from 'react';
import { ScrollView, TouchableOpacity } from 'react-native';
import { Text } from '../../../../shared/components/ui';
import { AchievementCategory } from '../../domain/achievements';
import { CATEGORY_META, CATEGORY_ORDER } from './achievementTheme';

export type CategoryFilter = AchievementCategory | 'all';

interface AchievementCategoryTabsProps {
  value: CategoryFilter;
  onChange: (value: CategoryFilter) => void;
}

const OPTIONS: { value: CategoryFilter; label: string }[] = [
  { value: 'all', label: 'Todas' },
  ...CATEGORY_ORDER.map((c) => ({ value: c, label: CATEGORY_META[c].label })),
];

/** Filtro por categoria em pílulas roláveis. */
export const AchievementCategoryTabs: React.FC<AchievementCategoryTabsProps> = ({ value, onChange }) => (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
    {OPTIONS.map((option) => {
      const active = option.value === value;
      return (
        <TouchableOpacity
          key={option.value}
          accessibilityRole="tab"
          accessibilityState={{ selected: active }}
          onPress={() => onChange(option.value)}
          className={`min-h-[36px] px-4 rounded-full justify-center border ${active ? 'bg-slate-50 border-slate-50' : 'bg-slate-900 border-slate-800'}`}
        >
          <Text className={`text-[13px] font-semibold ${active ? 'text-slate-950' : 'text-slate-300'}`}>{option.label}</Text>
        </TouchableOpacity>
      );
    })}
  </ScrollView>
);
