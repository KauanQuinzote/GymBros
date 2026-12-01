import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Text } from '../../../shared/components/ui';
import { Send, Play, Check } from 'lucide-react-native';
import { ChillingNudgeItem } from '../types';
import { SpeechService } from '../services/speechService';

interface NudgeCardProps {
  nudge: ChillingNudgeItem;
  isSent: boolean;
  onSend: (nudge: ChillingNudgeItem) => void;
}

/** Card da grade de provocações: tocar envia; "Ouvir" fala a frase no próprio aparelho. */
export const NudgeCard: React.FC<NudgeCardProps> = ({ nudge, isSent, onSend }) => (
  <TouchableOpacity
    accessibilityRole="button"
    accessibilityLabel={`Enviar: ${nudge.text}`}
    className={`flex-1 min-h-[96px] rounded-2xl border p-3.5 gap-3 ${isSent ? 'bg-emerald-500/15 border-emerald-500' : 'bg-slate-900 border-slate-800'}`}
    onPress={() => onSend(nudge)}
    activeOpacity={0.8}
  >
    <Text className="text-slate-50 text-[15px] leading-5 font-semibold">{nudge.text}</Text>
    <View className="mt-auto flex-row items-center justify-between">
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Ouvir provocação"
        className="flex-row items-center gap-1.5 min-h-[32px] pr-2"
        onPress={() => SpeechService.speak(nudge.text)}
        activeOpacity={0.6}
      >
        <Play className="text-blue-400" size={12} fill="currentColor" />
        <Text className="text-slate-400 text-xs font-semibold">Ouvir</Text>
      </TouchableOpacity>
      {isSent ? (
        <View className="flex-row items-center gap-1">
          <Check className="text-emerald-400" size={14} />
          <Text className="text-emerald-400 text-xs font-semibold">Enviado</Text>
        </View>
      ) : (
        <Send className="text-slate-500" size={14} />
      )}
    </View>
  </TouchableOpacity>
);
