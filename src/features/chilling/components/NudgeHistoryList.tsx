import React from 'react';
import { View } from 'react-native';
import { Text } from '../../../shared/components/ui';
import { Avatar } from '../../../shared/components/Avatar';
import { SectionHeader } from '../../../shared/components/SectionHeader';

interface NudgeHistoryListProps {
  nudgeHistory: Array<{ id: string; sender_name: string; created_at: string; nudge_text: string }>;
}

const initialsOf = (name: string) => name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();

/** Provocações recebidas/enviadas em lista compacta (design v2). */
export const NudgeHistoryList: React.FC<NudgeHistoryListProps> = ({ nudgeHistory }) => (
  <View>
    <SectionHeader title="Histórico de provocações" />
    {nudgeHistory.length === 0 ? (
      <View className="bg-slate-900 p-4 rounded-2xl border border-slate-800 items-center">
        <Text className="text-slate-500 text-[13px]">Nenhuma provocação enviada ainda.</Text>
      </View>
    ) : (
      <View className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden">
        {nudgeHistory.map((item, idx) => (
          <View key={item.id} className={`flex-row items-center gap-3 px-3.5 py-2.5 ${idx < nudgeHistory.length - 1 ? 'border-b border-slate-800' : ''}`}>
            <Avatar initials={initialsOf(item.sender_name)} color="#334155" size={32} />
            <View className="flex-1 min-w-0">
              <Text className="text-slate-50 text-sm font-semibold" numberOfLines={1}>{item.sender_name}</Text>
              <Text className="text-slate-400 text-[13px]" numberOfLines={1}>{item.nudge_text}</Text>
            </View>
            <Text className="text-slate-500 text-sm font-num">{item.created_at}</Text>
          </View>
        ))}
      </View>
    )}
  </View>
);
