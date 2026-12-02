import React from 'react';
import { TouchableOpacity, View } from 'react-native';
import { Minus } from 'lucide-react-native';
import { Text } from '../../../shared/components/ui';
import { Avatar } from '../../../shared/components/Avatar';
import { BroPresenceState } from '../../auth/context/AuthContext';

interface OfflineBrosStackProps {
  bros: BroPresenceState[];
  expanded: boolean;
  onToggle: () => void;
}

const MAX_DISCS = 4;
const SIZE = 48;
const RING = 2;
/** Quanto cada disco entra embaixo do anterior: sobra só uma meia-lua. */
const OVERLAP = 28;

const ring = (index: number) => ({
  marginLeft: index === 0 ? 0 : -OVERLAP,
  zIndex: MAX_DISCS + 1 - index,
  padding: RING,
  borderRadius: SIZE,
});

/** Bros offline empilhados como discos; tocar mostra ou recolhe a lista. */
export const OfflineBrosStack: React.FC<OfflineBrosStackProps> = ({ bros, expanded, onToggle }) => {
  const discs = bros.slice(0, MAX_DISCS);
  const hidden = bros.length - discs.length;

  if (expanded) {
    return (
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel="Recolher outros bros"
        className="h-[72px] justify-center"
        onPress={onToggle}
        activeOpacity={0.7}
      >
        <View className="w-11 h-11 rounded-full bg-slate-800 items-center justify-center">
          <Minus className="text-slate-300" size={18} />
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityState={{ expanded }}
      accessibilityLabel={`Ver outros ${bros.length} bros offline`}
      className="items-center gap-1.5"
      onPress={onToggle}
      activeOpacity={0.7}
    >
      <View className="flex-row items-center h-[72px]">
        {discs.map((bro, index) => (
          <View key={bro.user_id} testID="offline-disc" style={ring(index)} className="bg-slate-900">
            {/* Só o primeiro mostra as iniciais: nos de baixo elas sairiam cortadas. */}
            <Avatar initials={index === 0 ? bro.initials : ' '} color={bro.avatar_color} size={SIZE} />
          </View>
        ))}
        {hidden > 0 && <Text className="ml-1.5 text-slate-400 text-xs font-num">+{hidden}</Text>}
      </View>
      <Text className="text-slate-400 text-xs font-semibold">{`Outros (${bros.length})`}</Text>
    </TouchableOpacity>
  );
};
