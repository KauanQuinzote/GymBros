import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Text } from './ui';

interface SectionHeaderProps {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}

/** Rótulo de seção em caixa alta à esquerda e ação opcional em texto à direita. */
export const SectionHeader: React.FC<SectionHeaderProps> = ({ title, actionLabel, onAction }) => (
  <View className="flex-row items-center justify-between min-h-[24px] mb-2.5">
    <Text accessibilityRole="header" className="text-slate-400 text-[11px] font-semibold uppercase tracking-widest">
      {title}
    </Text>
    {actionLabel && onAction && (
      <TouchableOpacity accessibilityRole="button" className="min-h-[44px] justify-center" onPress={onAction}>
        <Text className="text-blue-400 text-sm font-semibold">{actionLabel}</Text>
      </TouchableOpacity>
    )}
  </View>
);
