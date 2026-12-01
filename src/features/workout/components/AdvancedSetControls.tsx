import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Text } from '../../../shared/components/ui';
import { ChevronDown } from 'lucide-react-native';
import { SetType } from '../../../shared/types';
import { SET_TYPE_META } from '../domain/setTypes';
import { SetTypeBadge } from './SetTypeBadge';
import { DropDraft, DropsetSubsetsEditor } from './DropsetSubsetsEditor';
import { AddSetTypeSelectorModal, BisetPartnerOption } from './AddSetTypeSelectorModal';

export interface AdvancedSetControlsProps {
  setType: SetType;
  partnerName?: string;
  partnerOptions: BisetPartnerOption[];
  drops: DropDraft[];
  selectorVisible: boolean;
  weightKg: string;
  reps: string;
  openSelector: () => void;
  closeSelector: () => void;
  selectType: (setType: SetType, partnerIndex?: number) => void;
  addDrop: (mainWeight: string, mainReps: string) => void;
  changeDrop: (index: number, drop: DropDraft) => void;
  removeDrop: (index: number) => void;
}

/** Seletor do tipo de série + campos extras (drops do Drop-set, parceiro do Bi-set). */
export const AdvancedSetControls: React.FC<AdvancedSetControlsProps> = ({
  setType, partnerName, partnerOptions, drops, selectorVisible, weightKg, reps,
  openSelector, closeSelector, selectType, addDrop, changeDrop, removeDrop,
}) => (
  <View className="gap-2">
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel="Alterar tipo de série"
      className="flex-row min-h-[44px] items-center gap-2 px-3 rounded-xl bg-slate-900 border border-slate-800"
      onPress={openSelector}
    >
      <SetTypeBadge setType={setType} />
      <Text className="text-slate-50 text-sm font-semibold flex-1">{SET_TYPE_META[setType].label}</Text>
      <ChevronDown className="text-slate-400" size={16} />
    </TouchableOpacity>

    {setType === 'biset' && partnerName && (
      <Text className="text-cyan-400 text-xs font-semibold">
        Bi-set com {partnerName}: alterne sem descanso
      </Text>
    )}

    {setType === 'dropset' && (
      <DropsetSubsetsEditor
        drops={drops}
        onChangeDrop={changeDrop}
        onAddDrop={() => addDrop(weightKg, reps)}
        onRemoveDrop={removeDrop}
      />
    )}

    <AddSetTypeSelectorModal
      visible={selectorVisible}
      value={setType}
      partnerOptions={partnerOptions}
      onSelect={selectType}
      onClose={closeSelector}
    />
  </View>
);
