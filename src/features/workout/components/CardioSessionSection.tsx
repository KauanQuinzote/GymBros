import React, { useState } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Text } from '../../../shared/components/ui';
import { Plus } from 'lucide-react-native';
import { CardioLogEntry, CardioModality } from '../../../shared/types';
import { CardioMetricValues, CardioService } from '../services/cardioService';
import { CardioLogModal } from './CardioLogModal';

interface CardioSessionSectionProps {
  cardioLogs: CardioLogEntry[];
  onLogCardio: (modality: CardioModality, values: CardioMetricValues) => Promise<boolean>;
}

/** Bloco de cardio do treino ativo: lista o que foi registrado e abre o registro por modalidade. */
export const CardioSessionSection: React.FC<CardioSessionSectionProps> = ({ cardioLogs, onLogCardio }) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const handleSave: CardioSessionSectionProps['onLogCardio'] = async (modality, values) => {
    const ok = await onLogCardio(modality, values);
    setSaved(ok);
    return ok;
  };
  const summary = CardioService.summarize(cardioLogs);

  return (
    <View className="bg-slate-900 mx-4 md:mx-6 mt-4 rounded-3xl p-4 md:p-6 border border-slate-800 gap-3">
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-1 min-w-0">
          <Text className="text-slate-50 text-base font-bold">Cardio</Text>
          <Text className="text-slate-400 text-xs tabular-nums">
            {summary ? CardioService.describeSummary(summary) : 'Nenhum cardio registrado neste treino.'}
          </Text>
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Registrar cardio"
          className="flex-row items-center gap-1 bg-slate-800 hover:bg-slate-700 min-h-[44px] px-3 rounded-xl"
          onPress={() => { setSaved(false); setModalOpen(true); }}
        >
          <Plus className="text-emerald-400" size={16} />
          <Text className="text-emerald-400 font-bold text-xs">Cardio</Text>
        </TouchableOpacity>
      </View>

      {saved && (
        <Text accessibilityLiveRegion="polite" className="text-emerald-400 text-xs font-semibold">Cardio salvo. +10 pts</Text>
      )}

      {cardioLogs.map((entry) => (
        <Text key={entry.id} className="text-slate-300 text-xs bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 tabular-nums">
          {CardioService.describeEntry(entry)}
        </Text>
      ))}

      {modalOpen && (
        <CardioLogModal visible onSave={handleSave} onClose={() => setModalOpen(false)} />
      )}
    </View>
  );
};
