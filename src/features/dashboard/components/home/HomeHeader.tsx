import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { LogOut } from 'lucide-react-native';
import { Text } from '../../../../shared/components/ui';
import { Avatar } from '../../../../shared/components/Avatar';
import { BroProfile } from '../../../../shared/types';
import { CommunityHeaderButton } from '../../../communities';

const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

interface HomeHeaderProps {
  profile: BroProfile;
  onLogout: () => void;
  now?: Date;
}

/** Topo da Home (design v2): avatar, data e saudação; comunidade e sair à direita. */
export const HomeHeader: React.FC<HomeHeaderProps> = ({ profile, onLogout, now = new Date() }) => (
  <View style={{ paddingTop: 52 }} className="px-4 md:px-6 pb-2 flex-row items-center gap-3 w-full max-w-5xl mx-auto">
    <Avatar initials={profile.initials} color={profile.avatar_color} size={44} online />
    <View className="flex-1 min-w-0">
      <Text className="text-slate-400 text-[11px] font-semibold uppercase tracking-widest">
        {WEEKDAYS[now.getDay()]} · {now.getDate()} {MONTHS[now.getMonth()]}
      </Text>
      <Text accessibilityRole="header" className="text-slate-50 text-[22px] leading-7 font-bold tracking-tight" numberOfLines={1}>
        Fala, {profile.name.split(' ')[0]}
      </Text>
    </View>
    <CommunityHeaderButton variant="icon" />
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel="Sair"
      className="w-11 h-11 rounded-2xl bg-slate-900 border border-slate-800 items-center justify-center"
      onPress={onLogout}
      activeOpacity={0.7}
    >
      <LogOut className="text-slate-300" size={18} />
    </TouchableOpacity>
  </View>
);
