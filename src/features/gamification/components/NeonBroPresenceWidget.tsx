import React, { useState } from 'react';
import { useAuth, BroPresenceState } from '../../auth/context/AuthContext';
import { useCommunity } from '../../communities';
import { BroTelemetryModal } from './BroTelemetryModal';
import { buildCommunityBros } from './buildCommunityBros';
import { CommunityPresenceCard } from './CommunityPresenceCard';

interface NeonBroPresenceWidgetProps {
  onNavigateToChilling?: () => void;
}

/** Um bloco de presença por comunidade do bro. Tocar no título torna a comunidade ativa (muda o placar). */
export const NeonBroPresenceWidget: React.FC<NeonBroPresenceWidgetProps> = ({ onNavigateToChilling }) => {
  const { profiles, onlineBros, activeProfile, partnerProfile, isPartnerOnline, partnerStatus } = useAuth();
  const { communities, activeCommunity, membersByCommunity, selectCommunity } = useCommunity();
  const [selected, setSelected] = useState<{ bro: BroPresenceState; communityId: string } | null>(null);

  // Ordem fixa (por nome): o bloco tocado não pode pular de lugar.
  const blocks = communities
    .map((community) => {
      const members = membersByCommunity[community.id];
      const ids = new Set((members ?? []).map((m) => m.user_id));
      const others = profiles.filter((p) => ids.has(p.id) && p.id !== activeProfile?.id);
      return {
        community,
        alone: members !== undefined && members.length <= 1,
        bros: buildCommunityBros({ profiles: others, onlineBros, partnerProfile, isPartnerOnline, partnerStatus }),
      };
    })
    // Só com o próprio bro: aparece apenas se houver outra comunidade, para poder alternar.
    .filter(({ bros, alone }) => bros.length > 0 || (alone && communities.length > 1));

  const sendNudge = async () => {
    const communityId = selected?.communityId;
    setSelected(null);
    // O Chilling só lista a comunidade ativa: sem trocar, o bro escolhido não apareceria lá.
    if (communityId && communityId !== activeCommunity?.id) await selectCommunity(communityId);
    onNavigateToChilling?.();
  };

  return (
    <>
      {blocks.map(({ community, bros }) => (
        <CommunityPresenceCard
          key={community.id}
          name={community.name}
          bros={bros}
          active={community.id === activeCommunity?.id}
          onSelectCommunity={() => void selectCommunity(community.id)}
          onSelectBro={(bro) => setSelected({ bro, communityId: community.id })}
        />
      ))}
      <BroTelemetryModal
        bro={selected?.bro ?? null}
        onClose={() => setSelected(null)}
        onSendNudge={() => void sendNudge()}
      />
    </>
  );
};
