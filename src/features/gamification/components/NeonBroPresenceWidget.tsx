import React, { useState } from 'react';
import { View, ScrollView } from 'react-native';
import { Text } from '../../../shared/components/ui';
import { useAuth, BroPresenceState } from '../../auth/context/AuthContext';
import { BroPresenceCard } from './BroPresenceCard';
import { OfflineBrosStack } from './OfflineBrosStack';
import { BroTelemetryModal } from './BroTelemetryModal';
import { buildCommunityBros } from './buildCommunityBros';
import { useCommunity, scopeToCommunity } from '../../communities';
import { Users } from 'lucide-react-native';

interface NeonBroPresenceWidgetProps {
  onNavigateToChilling?: () => void;
}

export const NeonBroPresenceWidget: React.FC<NeonBroPresenceWidgetProps> = ({
  onNavigateToChilling,
}) => {
  const { profiles, onlineBros, activeProfile, partnerProfile, isPartnerOnline, partnerStatus } = useAuth();
  const [selectedBro, setSelectedBro] = useState<BroPresenceState | null>(null);

  const [showOffline, setShowOffline] = useState(false);
  const { memberIds, activeCommunity } = useCommunity();

  // Apenas membros da comunidade ativa, ignorando o próprio usuário logado
  const otherProfiles = scopeToCommunity(profiles, memberIds ?? null, (p) => p.id).filter(
    (p) => p.id !== activeProfile?.id
  );

  const communityBros = buildCommunityBros({
    profiles: otherProfiles,
    onlineBros,
    partnerProfile,
    isPartnerOnline,
    partnerStatus,
  });

  const onlineList = communityBros.filter((b) => b.status !== 'OFFLINE');
  const offlineList = communityBros.filter((b) => b.status === 'OFFLINE');
  const visibleBros = showOffline ? communityBros : onlineList;

  if (otherProfiles.length === 0) {
    return null;
  }

  return (
    <View className="bg-slate-900 border border-slate-800 rounded-3xl py-5 overflow-hidden">
      {/* Header do Widget */}
      <View className="flex-row justify-between items-center gap-2 mb-3.5 px-5">
        <View className="flex-row items-center gap-2 flex-1 min-w-0">
          <Users className="text-cyan-400" size={18} />
          <Text numberOfLines={1} className="shrink text-slate-100 text-sm font-extrabold">
            {activeCommunity?.name ?? 'Comunidade dos Bros'}
          </Text>
        </View>
        <View className="bg-cyan-400/20 px-2.5 py-0.5 rounded-full border border-cyan-400/40">
          <Text className="text-cyan-400 text-xs font-black">{onlineList.length} Monstro(s)</Text>
        </View>
      </View>

      {/* Carrossel / Linha Horizontal dos Bros */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        // Rola de ponta a ponta do cartão; o padding dá espaço ao brilho dos avatares sem vazar.
        contentContainerStyle={{ gap: 14, paddingVertical: 12, paddingHorizontal: 20 }}
      >
        {visibleBros.map((bro) => (
          <BroPresenceCard
            key={bro.user_id}
            bro={bro}
            onPress={() => setSelectedBro(bro)}
          />
        ))}
        {offlineList.length > 0 && (
          <OfflineBrosStack
            bros={offlineList}
            expanded={showOffline}
            onToggle={() => setShowOffline((open) => !open)}
          />
        )}
      </ScrollView>

      {/* Modal de Telemetria e Detalhes ao Tocar no Bro */}
      <BroTelemetryModal
        bro={selectedBro}
        onClose={() => setSelectedBro(null)}
        onSendNudge={() => {
          setSelectedBro(null);
          if (onNavigateToChilling) onNavigateToChilling();
        }}
      />
    </View>
  );
};
