import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Text, TextInput } from '../../../shared/components/ui';
import { Plus, Trash2 } from 'lucide-react-native';

export interface DropDraft {
  weight: string;
  reps: string;
}

interface DropsetSubsetsEditorProps {
  drops: DropDraft[];
  onChangeDrop: (index: number, drop: DropDraft) => void;
  onAddDrop: () => void;
  onRemoveDrop: (index: number) => void;
}

const inputClass =
  'flex-1 min-w-0 bg-slate-900 text-white rounded-xl min-h-[44px] px-2 text-xl font-num text-center border border-slate-800 tabular-nums';

/** Edita os drops de um Drop-set, cada um com carga e repetições independentes. */
export const DropsetSubsetsEditor: React.FC<DropsetSubsetsEditorProps> = ({
  drops, onChangeDrop, onAddDrop, onRemoveDrop,
}) => (
  <View className="gap-2">
    {drops.map((drop, idx) => (
      <View key={idx} className="flex-row items-center gap-2">
        <Text className="text-yellow-300 text-xs font-bold w-12">Drop {idx + 1}</Text>
        <TextInput
          accessibilityLabel={`Carga do drop ${idx + 1}`}
          className={inputClass}
          keyboardType="numeric"
          value={drop.weight}
          onChangeText={(weight) => onChangeDrop(idx, { ...drop, weight })}
        />
        <Text className="text-slate-400 text-xs">kg</Text>
        <TextInput
          accessibilityLabel={`Repetições do drop ${idx + 1}`}
          className={inputClass}
          keyboardType="numeric"
          value={drop.reps}
          onChangeText={(reps) => onChangeDrop(idx, { ...drop, reps })}
        />
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={`Remover drop ${idx + 1}`}
          className="min-h-[44px] min-w-[44px] rounded-xl items-center justify-center bg-slate-800"
          onPress={() => onRemoveDrop(idx)}
        >
          <Trash2 className="text-rose-500" size={16} />
        </TouchableOpacity>
      </View>
    ))}
    <TouchableOpacity
      accessibilityRole="button"
      className="flex-row min-h-[44px] rounded-xl items-center justify-center gap-2 border border-yellow-300/40 bg-yellow-300/10"
      onPress={onAddDrop}
    >
      <Plus className="text-yellow-300" size={16} />
      <Text className="text-yellow-300 font-bold text-xs">Adicionar drop</Text>
    </TouchableOpacity>
  </View>
);
