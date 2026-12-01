import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Text } from './ui';

export interface BottomTabItem<K extends string> {
  key: K;
  label: string;
  Icon: React.ComponentType<{ color?: string; size?: number }>;
}

interface BottomTabBarProps<K extends string> {
  items: BottomTabItem<K>[];
  active: K;
  onChange: (key: K) => void;
}

const ACTIVE = '#3B82F6';
const INACTIVE = '#64748B';

/** Navegação inferior (padrão 08): aba ativa só pela cor azul no ícone e no rótulo, sem fundo. */
export function BottomTabBar<K extends string>({ items, active, onChange }: BottomTabBarProps<K>) {
  return (
    <View accessibilityRole="tablist" className="bg-slate-900 border-t border-slate-800 pt-1.5 pb-2 px-2">
      <View className="w-full max-w-5xl mx-auto flex-row">
        {items.map(({ key, label, Icon }) => {
          const selected = key === active;
          return (
            <TouchableOpacity
              key={key}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              className="flex-1 items-center justify-center min-h-[48px] py-1.5 gap-1"
              onPress={() => onChange(key)}
              activeOpacity={0.7}
            >
              <Icon color={selected ? ACTIVE : INACTIVE} size={22} />
              <Text className={`text-[11px] font-semibold ${selected ? 'text-blue-500' : 'text-slate-500'}`}>{label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}
