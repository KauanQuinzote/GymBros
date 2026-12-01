import React, { useState } from 'react';
import { Modal, View, TouchableOpacity } from 'react-native';
import { Text } from '../../../shared/components/ui';
import * as Haptics from 'expo-haptics';
import { SET_TYPES, SetType } from '../../../shared/types';
import { SET_TYPE_META } from '../domain/setTypes';
import { SetTypeBadge } from './SetTypeBadge';

export interface BisetPartnerOption {
  index: number;
  name: string;
}

interface AddSetTypeSelectorModalProps {
  visible: boolean;
  value: SetType;
  partnerOptions: BisetPartnerOption[];
  onSelect: (setType: SetType, partnerIndex?: number) => void;
  onClose: () => void;
}

const triggerSelectionHaptic = () => {
  try { Promise.resolve(Haptics.selectionAsync()).catch(() => {}); } catch {}
};

const rowClass = (active: boolean) =>
  `min-h-[44px] flex-row items-center gap-3 px-4 rounded-2xl border ${
    active ? 'bg-blue-600/15 border-blue-500' : 'bg-slate-950 border-slate-800'
  }`;

export const AddSetTypeSelectorModal: React.FC<AddSetTypeSelectorModalProps> = ({
  visible, value, partnerOptions, onSelect, onClose,
}) => {
  const [pickingPartner, setPickingPartner] = useState(false);

  const choose = (setType: SetType, partnerIndex?: number) => {
    triggerSelectionHaptic();
    setPickingPartner(false);
    onSelect(setType, partnerIndex);
  };

  const handleType = (setType: SetType) => {
    if (setType !== 'biset') return choose(setType);
    if (partnerOptions.length === 1) return choose('biset', partnerOptions[0].index);
    setPickingPartner(true);
  };

  const close = () => { setPickingPartner(false); onClose(); };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      <View className="flex-1 bg-slate-950/90 justify-center items-center p-5">
        <View className="bg-slate-900 rounded-3xl p-5 w-full max-w-[360px] border border-slate-800 gap-2">
          <Text className="text-slate-50 text-base font-bold mb-2">
            {pickingPartner ? 'Bi-set com qual exercício?' : 'Tipo de série'}
          </Text>
          {!pickingPartner &&
            SET_TYPES.map((setType) => {
              const meta = SET_TYPE_META[setType];
              const disabled = setType === 'biset' && partnerOptions.length === 0;
              return (
                <TouchableOpacity key={setType} accessibilityRole="button" accessibilityLabel={`Tipo ${meta.label}`} disabled={disabled} className={`${rowClass(value === setType)} ${disabled ? 'opacity-40' : ''}`} onPress={() => handleType(setType)}>
                  <SetTypeBadge setType={setType} />
                  <View className="flex-1 py-2">
                    <Text className="text-slate-50 text-sm font-semibold">{meta.label}</Text>
                    <Text className="text-slate-400 text-xs">{meta.description}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          {pickingPartner &&
            partnerOptions.map((option) => (
              <TouchableOpacity key={option.index} accessibilityRole="button" className={rowClass(false)} onPress={() => choose('biset', option.index)}>
                <Text className="text-slate-50 text-sm font-semibold py-2">{option.name}</Text>
              </TouchableOpacity>
            ))}
          <TouchableOpacity accessibilityRole="button" className="min-h-[44px] items-center justify-center mt-2" onPress={close}>
            <Text className="text-slate-400 font-semibold text-sm">Cancelar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};
