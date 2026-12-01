import React from 'react';
import { View } from 'react-native';
import { Text } from './ui';

interface ScreenTitleProps {
  label: string;
  title: string;
  right?: React.ReactNode;
}

/** Topo das abas (design v2): rótulo em caixa alta acima do título grande; ação opcional à direita. */
export const ScreenTitle: React.FC<ScreenTitleProps> = ({ label, title, right }) => (
  <View style={{ paddingTop: 52 }} className="px-4 md:px-6 pb-4 flex-row items-end justify-between gap-3 w-full max-w-5xl mx-auto">
    <View className="flex-1 min-w-0 gap-1">
      <Text className="text-slate-400 text-[11px] font-semibold uppercase tracking-widest">{label}</Text>
      <Text accessibilityRole="header" className="text-slate-50 text-[30px] leading-9 font-bold tracking-tight" numberOfLines={1}>
        {title}
      </Text>
    </View>
    {right}
  </View>
);
