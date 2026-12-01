import React from 'react';
import { View } from 'react-native';
import { Text } from '../../../shared/components/ui';
import { BroProfile } from '../../../shared/types';
import { Dumbbell, Flame, Zap, ShieldCheck, CheckCircle2, Lock } from 'lucide-react-native';
import { SectionHeader } from '../../../shared/components/SectionHeader';
import { formatNumber } from '../../../shared/utils/numberFormat';

interface AchievementsListProps {
  activeProfile: BroProfile | null;
}

export const AchievementsList: React.FC<AchievementsListProps> = ({ activeProfile }) => {
  const achievements: {
    id: string; title: string; desc: string; IconComponent: typeof Dumbbell; iconColor: string; unlocked: boolean;
    progress?: { value: number; target: number };
  }[] = [
    {
      id: 'ach-1',
      title: 'Clube 100kg',
      desc: 'Completou uma série com 100kg ou mais no treino',
      IconComponent: Dumbbell,
      iconColor: '#0A84FF',
      unlocked: true,
    },
    {
      id: 'ach-2',
      title: 'Consistência de Aço',
      desc: 'Alcançou uma sequência de 3 dias seguidos de treino',
      IconComponent: Flame,
      iconColor: '#FF9F0A',
      unlocked: Boolean(activeProfile && activeProfile.streak >= 3),
      progress: { value: Math.min(activeProfile?.streak ?? 0, 3), target: 3 },
    },
    {
      id: 'ach-3',
      title: 'Bro de Elite',
      desc: 'Acumulou mais de 200 Bro Points',
      IconComponent: Zap,
      iconColor: '#FFD60A',
      unlocked: Boolean(activeProfile && activeProfile.bro_points >= 200),
      progress: { value: Math.min(activeProfile?.bro_points ?? 0, 200), target: 200 },
    },
    {
      id: 'ach-4',
      title: 'Alta Performance',
      desc: 'Concluiu um treino com 100% de presença',
      IconComponent: ShieldCheck,
      iconColor: '#30D158',
      unlocked: false,
    },
  ];

  const done = achievements.filter((a) => a.unlocked).length;
  return (
    <View>
      <SectionHeader title={`Conquistas · ${done} de ${achievements.length}`} />
      <View className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden">
        {achievements.map((ach, idx) => {
          const IconComp = ach.IconComponent;
          return (
            <View key={ach.id} className={`flex-row items-center px-3.5 py-3 gap-3 ${idx < achievements.length - 1 ? 'border-b border-slate-800' : ''}`}>
              <View className={`w-10 h-10 rounded-xl justify-center items-center ${ach.unlocked ? 'bg-emerald-400/10' : 'bg-slate-800'}`}>
                {ach.unlocked ? <CheckCircle2 color="#34D399" size={20} /> : ach.progress ? <IconComp color={ach.iconColor} size={18} /> : <Lock color="#64748B" size={18} />}
              </View>
              <View className="flex-1 min-w-0 gap-0.5">
                <Text className={`text-[15px] font-semibold ${ach.unlocked ? 'text-slate-50' : 'text-slate-300'}`}>{ach.title}</Text>
                <Text className="text-slate-400 text-[13px]">{ach.desc}</Text>
                {!ach.unlocked && ach.progress ? (
                  <View className="h-1 rounded-full bg-slate-800 overflow-hidden mt-1.5">
                    <View className="h-full rounded-full bg-amber-400" style={{ width: `${Math.round((ach.progress.value / ach.progress.target) * 100)}%` }} />
                  </View>
                ) : null}
              </View>
              {ach.unlocked ? (
                <Text className="text-emerald-400 text-[11px] font-semibold uppercase tracking-widest">Feito</Text>
              ) : ach.progress ? (
                <Text className="text-slate-300 text-base font-num tabular-nums">
                  {formatNumber(ach.progress.value, 0)}<Text className="text-slate-500 text-base font-num">/{formatNumber(ach.progress.target, 0)}</Text>
                </Text>
              ) : (
                <Text className="text-slate-500 text-[11px] font-semibold uppercase tracking-widest">Bloqueado</Text>
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
};
