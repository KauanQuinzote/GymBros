import React, { useState } from 'react';
import { View, ScrollView, TouchableOpacity } from 'react-native';
import { Check, Users } from 'lucide-react-native';
import { Text } from '../../../shared/components/ui';
import { BroPresenceState } from '../../auth/context/AuthContext';
import { BroPresenceCard } from './BroPresenceCard';
import { OfflineBrosStack } from './OfflineBrosStack';

interface CommunityPresenceCardProps {
  name: string;
  bros: BroPresenceState[];
  /** Comunidade ativa: é a do placar e do resto do app. */
  active: boolean;
  onSelectCommunity: () => void;
  onSelectBro: (bro: BroPresenceState) => void;
}

/** Bloco de uma comunidade na Home: online em destaque e offline em "Outros". */
export const CommunityPresenceCard: React.FC<CommunityPresenceCardProps> = ({ name, bros, active, onSelectCommunity, onSelectBro }) => {
  const [showOffline, setShowOffline] = useState(false);
  const onlineList = bros.filter((b) => b.status !== 'OFFLINE');
  const offlineList = bros.filter((b) => b.status === 'OFFLINE');
  const visibleBros = showOffline ? bros : onlineList;

  return (
    <View testID="community-presence-card" className={`bg-slate-900 border rounded-3xl pt-3 pb-5 overflow-hidden ${active ? 'border-cyan-400/60' : 'border-slate-800'}`}>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityState={{ selected: active }}
        accessibilityLabel={active ? `${name}, comunidade ativa` : `Ver o placar de ${name}`}
        className="flex-row justify-between items-center gap-2 mb-1.5 px-5 min-h-[44px]"
        onPress={onSelectCommunity}
        disabled={active}
        activeOpacity={0.7}
      >
        <View className="flex-row items-center gap-2 flex-1 min-w-0">
          <Users className="text-cyan-400" size={18} />
          <Text numberOfLines={1} className="shrink text-slate-100 text-sm font-extrabold">{name}</Text>
          {active && <Check className="text-emerald-400" size={16} />}
        </View>
        <View className="bg-cyan-400/20 px-2.5 py-0.5 rounded-full border border-cyan-400/40">
          <Text className="text-cyan-400 text-xs font-black">{onlineList.length} Monstro(s)</Text>
        </View>
      </TouchableOpacity>

      {bros.length === 0 && <Text className="text-slate-400 text-sm px-5 pt-1">Só você por aqui ainda.</Text>}

      {bros.length > 0 && <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        // Rola de ponta a ponta do cartão; o padding dá espaço ao brilho dos avatares sem vazar.
        contentContainerStyle={{ gap: 14, paddingVertical: 12, paddingHorizontal: 20 }}
      >
        {visibleBros.map((bro) => (
          <BroPresenceCard key={bro.user_id} bro={bro} onPress={() => onSelectBro(bro)} />
        ))}
        {offlineList.length > 0 && (
          <OfflineBrosStack
            bros={offlineList}
            expanded={showOffline}
            onToggle={() => setShowOffline((open) => !open)}
          />
        )}
      </ScrollView>}
    </View>
  );
};
