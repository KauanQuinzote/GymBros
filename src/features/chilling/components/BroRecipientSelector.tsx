import React from 'react';
import { View, TouchableOpacity, ScrollView } from 'react-native';
import { Avatar } from '../../../shared/components/Avatar';
import { Text } from '../../../shared/components/ui';
import { useAuth } from '../../auth/context/AuthContext';
import { useCommunity, scopeToCommunity } from '../../communities';
import { Users } from 'lucide-react-native';

interface BroRecipientSelectorProps {
  selectedRecipientId: string | null; // null means 'ALL'
  onSelectRecipient: (recipientId: string | null) => void;
}

export const BroRecipientSelector: React.FC<BroRecipientSelectorProps> = ({
  selectedRecipientId,
  onSelectRecipient,
}) => {
  const { profiles, onlineBros, activeProfile } = useAuth();

  const { memberIds } = useCommunity();

  // Apenas membros da comunidade ativa (não mostrar a si próprio como destinatário)
  const eligibleProfiles = scopeToCommunity(profiles, memberIds ?? null, (p) => p.id).filter(
    (p) => p.id !== activeProfile?.id
  );

  const otherProfiles = Array.from(new Map(eligibleProfiles.map((profile) => [profile.id, profile])).values());

  const item = (key: string, selected: boolean, onPress: () => void, avatar: React.ReactNode, label: string, sub?: string, a11yLabel?: string) => (
    <TouchableOpacity
      key={key}
      accessibilityRole="button"
      accessibilityLabel={a11yLabel}
      accessibilityState={{ selected }}
      className="items-center gap-1.5 w-[72px]"
      onPress={onPress}
      activeOpacity={0.8}
    >
      <View className={`p-[3px] rounded-full border-2 ${selected ? 'border-blue-500' : 'border-transparent'}`}>{avatar}</View>
      <Text className={`text-xs font-semibold ${selected ? 'text-slate-50' : 'text-slate-400'}`} numberOfLines={1}>
        {label}
      </Text>
      {sub ? <Text className="text-emerald-400 text-[10px] font-semibold -mt-1">{sub}</Text> : null}
    </TouchableOpacity>
  );

  return (
    <View className="gap-2.5">
      <Text className="text-slate-400 text-[11px] font-semibold uppercase tracking-widest">Mandar para</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 4 }}>
        {item(
          'all',
          selectedRecipientId === null,
          () => onSelectRecipient(null),
          <View className="w-11 h-11 rounded-full bg-slate-800 items-center justify-center">
            <Users color={selectedRecipientId === null ? '#F8FAFC' : '#94A3B8'} size={18} />
          </View>,
          'Todos',
          undefined,
          'Todos os Bros'
        )}
        {otherProfiles.map((bro) => {
          const presence = onlineBros.find((b) => b.user_id === bro.id);
          const isTraining = presence?.status === 'TRAINING';
          const isOnline = presence?.status === 'ONLINE' || isTraining;
          return item(
            bro.id,
            selectedRecipientId === bro.id,
            () => onSelectRecipient(bro.id),
            <Avatar initials={bro.initials} color={bro.avatar_color} size={44} online={isOnline} />,
            bro.name.split(' ')[0],
            isTraining ? 'treinando' : undefined
          );
        })}
      </ScrollView>
    </View>
  );
};
