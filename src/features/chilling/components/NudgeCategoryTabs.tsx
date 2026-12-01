import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Text } from '../../../shared/components/ui';
import { NudgeCategory } from '../types';

const CATEGORIES: { key: NudgeCategory; label: string }[] = [
  { key: 'frango', label: 'Frango' },
  { key: 'pesado', label: 'Pesado' },
  { key: 'brother', label: 'Brother' },
];

interface NudgeCategoryTabsProps {
  selectedCategory: NudgeCategory;
  onSelectCategory: (cat: NudgeCategory) => void;
}

export const NudgeCategoryTabs: React.FC<NudgeCategoryTabsProps> = ({
  selectedCategory,
  onSelectCategory,
}) => {
  return (
    <View accessibilityRole="tablist" className="flex-row bg-slate-900 border border-slate-800 rounded-xl p-[3px]">
      {CATEGORIES.map(({ key, label }) => {
        const active = selectedCategory === key;
        return (
          <TouchableOpacity
            key={key}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            className={`flex-1 min-h-[36px] rounded-lg items-center justify-center ${active ? 'bg-slate-50' : ''}`}
            onPress={() => onSelectCategory(key)}
            activeOpacity={0.8}
          >
            <Text className={`text-sm font-semibold ${active ? 'text-slate-950' : 'text-slate-400'}`}>{label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};
