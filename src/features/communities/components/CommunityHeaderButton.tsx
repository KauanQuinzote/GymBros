import React, { useState } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Text } from '../../../shared/components/ui';
import { Users } from 'lucide-react-native';
import { useCommunity } from '../context/CommunityContext';
import { CommunitySelectorModal } from './CommunitySelectorModal';

/** `variant="icon"`: botão quadrado de 44px para cabeçalhos (design v2). */
export const CommunityHeaderButton: React.FC<{ variant?: 'pill' | 'icon' }> = ({ variant = 'pill' }) => {
  const { activeCommunity } = useCommunity();
  const [open, setOpen] = useState(false);

  if (variant === 'icon') {
    return (
      <>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={`Comunidade: ${activeCommunity?.name ?? 'nenhuma'}`}
          className="w-11 h-11 rounded-2xl bg-slate-900 border border-slate-800 items-center justify-center"
          onPress={() => setOpen(true)}
          activeOpacity={0.7}
        >
          <Users className="text-slate-300" size={20} />
        </TouchableOpacity>
        <CommunitySelectorModal visible={open} onClose={() => setOpen(false)} />
      </>
    );
  }

  return (
    <View className="flex-row px-5 pt-3 pb-1">
      <TouchableOpacity
        className="flex-row items-center gap-2 bg-slate-900 border border-slate-800 rounded-2xl px-3 py-1.5"
        onPress={() => setOpen(true)}
        activeOpacity={0.7}
      >
        <Users className="text-cyan-400" size={16} />
        <Text className="text-slate-50 text-xs font-bold" numberOfLines={1}>
          {activeCommunity?.name ?? 'Sem comunidade'}
        </Text>
      </TouchableOpacity>
      <CommunitySelectorModal visible={open} onClose={() => setOpen(false)} />
    </View>
  );
};
