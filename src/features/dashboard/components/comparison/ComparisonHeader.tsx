import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Users, Globe, CloudOff } from 'lucide-react-native';
import { Text } from '../../../../shared/components/ui';
import { ComparisonRemoteStatus } from '../../hooks/useComparison';

interface ComparisonHeaderProps {
  status: ComparisonRemoteStatus;
  group: { name: string; count: number | null } | null;
  appCount: number | null;
  onRetry: () => void;
}

const active = (n: number | null, status: ComparisonRemoteStatus) => (status === 'loading' ? 'Carregando' : n === null ? '—' : `${n} ativos`);

const Scope: React.FC<{ icon: React.ReactNode; title: string; detail: string }> = ({ icon, title, detail }) => (
  <View className="flex-1 flex-row items-center gap-2.5 bg-slate-900 border border-slate-800 rounded-2xl px-3 py-2.5">
    {icon}
    <View className="flex-1">
      <Text className="text-slate-50 text-sm font-semibold" numberOfLines={1}>{title}</Text>
      <Text className="text-slate-500 text-xs">{detail}</Text>
    </View>
  </View>
);

/** Com quem você está sendo comparado, na janela das últimas 4 semanas. */
export const ComparisonHeader: React.FC<ComparisonHeaderProps> = ({ status, group, appCount, onRetry }) => (
  <View className="gap-2">
    <Text className="text-slate-400 text-xs">Últimas 4 semanas, contando quem treinou pelo menos uma vez.</Text>
    <View className="flex-row gap-2">
      <Scope icon={<Users size={18} color="#34D399" />} title={group?.name ?? 'Sem grupo ativo'} detail={group ? active(group.count, status) : 'Entre em um grupo'} />
      <Scope icon={<Globe size={18} color="#CBD5E1" />} title="Todos os usuários" detail={active(appCount, status)} />
    </View>
    {(status === 'error' || status === 'unavailable') && (
      <View className="flex-row items-center gap-3 bg-slate-900 border border-amber-500/40 rounded-2xl px-3 py-2.5">
        <CloudOff size={18} color="#FBBF24" />
        <View className="flex-1">
          <Text className="text-slate-50 text-sm font-semibold">Não deu para carregar a comparação</Text>
          <Text className="text-slate-400 text-xs">Seus números continuam aqui. Confira a conexão.</Text>
        </View>
        <TouchableOpacity accessibilityRole="button" onPress={onRetry} className="min-h-[36px] px-3 rounded-xl bg-slate-800 items-center justify-center">
          <Text className="text-slate-50 text-xs font-semibold">Tentar de novo</Text>
        </TouchableOpacity>
      </View>
    )}
  </View>
);
