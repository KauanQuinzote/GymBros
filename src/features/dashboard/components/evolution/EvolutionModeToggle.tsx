import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Text } from '../../../../shared/components/ui';

export type EvolutionMode = 'progress' | 'compare';

const MODES: { value: EvolutionMode; label: string }[] = [
  { value: 'progress', label: 'Meu progresso' },
  { value: 'compare', label: 'Comparar' },
];

interface EvolutionModeToggleProps {
  value: EvolutionMode;
  onChange: (mode: EvolutionMode) => void;
}

/** Alterna a Evolução entre o próprio histórico e a comparação com o grupo e o app. */
export const EvolutionModeToggle: React.FC<EvolutionModeToggleProps> = ({ value, onChange }) => (
  <View accessibilityRole="tablist" accessibilityLabel="Modo da Evolução" className="flex-row bg-slate-900 border border-slate-800 rounded-2xl p-1">
    {MODES.map((m) => {
      const active = m.value === value;
      return (
        <TouchableOpacity
          key={m.value}
          accessibilityRole="tab"
          accessibilityLabel={m.label}
          accessibilityState={{ selected: active }}
          className={`flex-1 min-h-[40px] rounded-xl items-center justify-center ${active ? 'bg-blue-600' : ''}`}
          onPress={() => onChange(m.value)}
        >
          <Text className={`text-sm font-semibold ${active ? 'text-white' : 'text-slate-400'}`}>{m.label}</Text>
        </TouchableOpacity>
      );
    })}
  </View>
);
