import React from 'react';
import { View } from 'react-native';
import { Text } from '../../../shared/components/ui';
import { Avatar } from '../../../shared/components/Avatar';
import { SectionHeader } from '../../../shared/components/SectionHeader';
import { BroProfile } from '../../../shared/types';
import { formatNumber } from '../../../shared/utils/numberFormat';

interface LeaderboardCardProps {
  profiles: BroProfile[];
  activeProfile: BroProfile;
  onlineIds?: string[];
  communityName?: string;
  onSeeCommunity?: () => void;
}

/** Placar em lista (design v2): posição, avatar, nome e pontos; a sua linha fica destacada. */
export const LeaderboardCard: React.FC<LeaderboardCardProps> = ({ profiles = [], activeProfile, onlineIds = [], communityName, onSeeCommunity }) => {
  const sorted = Array.isArray(profiles) && profiles.length ? [...profiles].sort((a, b) => b.bro_points - a.bro_points) : [activeProfile];

  return (
    <View>
      <SectionHeader title={communityName ? `Placar · ${communityName}` : 'Placar Bro Points'} actionLabel={onSeeCommunity ? 'Comunidade' : undefined} onAction={onSeeCommunity} />
      <View className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden">
        {sorted.map((p, idx) => {
          const isMe = p.id === activeProfile?.id;
          return (
            <View
              key={p.id}
              className={`flex-row items-center gap-3 px-4 py-2.5 ${idx < sorted.length - 1 ? 'border-b border-slate-800' : ''} ${isMe ? 'bg-blue-600/10' : ''}`}
            >
              <Text className={`w-5 text-lg font-num ${idx === 0 ? 'text-amber-400' : 'text-slate-500'}`}>{idx + 1}</Text>
              <Avatar initials={p.initials} color={p.avatar_color} size={36} online={isMe || onlineIds.includes(p.id)} />
              <Text className="flex-1 text-slate-50 text-[15px] font-semibold" numberOfLines={1}>
                {p.name}
                {isMe ? <Text className="text-blue-400 text-xs font-semibold">  você</Text> : null}
              </Text>
              <Text className="text-slate-50 text-lg font-num tabular-nums">
                {formatNumber(p.bro_points, 0)}
                <Text className="text-slate-400 text-xs font-medium"> pts</Text>
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
};
