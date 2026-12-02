import React, { useState } from 'react';
import { View, ScrollView, TouchableOpacity } from 'react-native';
import { Text } from '../../../shared/components/ui';
import { ScreenTitle } from '../../../shared/components/ScreenTitle';
import { CHILLING_NUDGES } from '../data/nudges';
import { useChilling } from '../context/ChillingContext';
import { NudgeCategory, ChillingNudgeItem } from '../types';
import { useCommunity } from '../../communities';
import { OneViewInbox, SendOneViewPhotoButton } from '../../one-view-photos';
import { NudgeCategoryTabs } from '../components/NudgeCategoryTabs';
import { NudgeCard } from '../components/NudgeCard';
import { NudgeHistoryList } from '../components/NudgeHistoryList';
import { SoundboardPicker } from '../components/SoundboardPicker';
import { BroRecipientSelector } from '../components/BroRecipientSelector';
import { CustomTtsInput } from '../components/CustomTtsInput';
import { Music, Mic } from 'lucide-react-native';

type ChillingPanel = 'none' | 'soundboard' | 'voice_tts';

export const ChillingScreen: React.FC = () => {
  const { sendNudge, nudgeHistory } = useChilling();
  const { activeCommunity } = useCommunity();
  const [panel, setPanel] = useState<ChillingPanel>('none');
  const [selectedRecipientId, setSelectedRecipientId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<NudgeCategory>('frango');
  const [sentSuccessId, setSentSuccessId] = useState<string | null>(null);
  const [isSendingCustom, setIsSendingCustom] = useState(false);

  const filteredNudges = CHILLING_NUDGES.filter((n) => n.category === selectedCategory);
  const rows: ChillingNudgeItem[][] = [];
  filteredNudges.forEach((n, i) => (i % 2 === 0 ? rows.push([n]) : rows[rows.length - 1].push(n)));

  const handleSendNudge = async (nudge: ChillingNudgeItem) => {
    await sendNudge(nudge.text, nudge.category, undefined, selectedRecipientId);
    setSentSuccessId(nudge.id);
    setTimeout(() => setSentSuccessId(null), 2000);
  };

  const handleSendCustomTts = async (text: string) => {
    setIsSendingCustom(true);
    await sendNudge(text, 'pesado', undefined, selectedRecipientId);
    setIsSendingCustom(false);
  };

  const togglePanel = (next: ChillingPanel) => setPanel((current) => (current === next ? 'none' : next));

  const panelButton = (key: ChillingPanel, label: string, Icon: typeof Music) => {
    const active = panel === key;
    return (
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityState={{ expanded: active }}
        className={`flex-1 flex-row items-center justify-center gap-2 min-h-[48px] rounded-2xl border ${active ? 'bg-blue-600/15 border-blue-500' : 'bg-slate-900 border-slate-700'}`}
        onPress={() => togglePanel(key)}
        activeOpacity={0.8}
      >
        <Icon color={active ? '#60A5FA' : '#F8FAFC'} size={16} />
        <Text className={`text-sm font-semibold ${active ? 'text-blue-400' : 'text-slate-50'}`}>{label}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <View className="flex-1 bg-slate-950">
      <ScreenTitle label="Provocações" title="Chilling" />
      <ScrollView contentContainerStyle={{ paddingBottom: 50 }}>
        <View className="w-full max-w-5xl mx-auto px-4 md:px-6 gap-4">
          <BroRecipientSelector selectedRecipientId={selectedRecipientId} onSelectRecipient={setSelectedRecipientId} />
          <SendOneViewPhotoButton recipientId={selectedRecipientId} communityId={activeCommunity?.id ?? null} />
          <OneViewInbox />

          <NudgeCategoryTabs selectedCategory={selectedCategory} onSelectCategory={setSelectedCategory} />

          {filteredNudges.length === 0 ? (
            <View className="py-10 items-center justify-center bg-slate-900 rounded-2xl border border-slate-800 p-6">
              <Text className="text-slate-400 text-sm text-center">Nenhuma frase disponível nesta categoria no momento.</Text>
            </View>
          ) : (
            <View className="gap-2.5">
              {rows.map((row) => (
                <View key={row[0].id} className="flex-row gap-2.5">
                  {row.map((nudge) => (
                    <NudgeCard key={nudge.id} nudge={nudge} isSent={sentSuccessId === nudge.id} onSend={handleSendNudge} />
                  ))}
                  {row.length === 1 && <View className="flex-1" />}
                </View>
              ))}
            </View>
          )}

          <View className="flex-row gap-2.5">
            {panelButton('soundboard', 'Soundboard', Music)}
            {panelButton('voice_tts', 'Narração', Mic)}
          </View>

          {panel === 'soundboard' && <SoundboardPicker selectedRecipientId={selectedRecipientId} />}
          {panel === 'voice_tts' && <CustomTtsInput onSendCustomTts={handleSendCustomTts} isSending={isSendingCustom} />}

          <NudgeHistoryList nudgeHistory={nudgeHistory} />
        </View>
      </ScrollView>
    </View>
  );
};

export const BromanceScreen = ChillingScreen;
