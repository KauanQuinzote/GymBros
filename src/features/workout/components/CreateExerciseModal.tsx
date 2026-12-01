import React from 'react';
import { Modal, View, TouchableOpacity } from 'react-native';
import { Text, TextInput } from '../../../shared/components/ui';
import { X } from 'lucide-react-native';

interface CreateExerciseModalProps {
  visible: boolean;
  routineTitle?: string;
  exName: string;
  exSets: string;
  exReps: string;
  onChangeName: (val: string) => void;
  onChangeSets: (val: string) => void;
  onChangeReps: (val: string) => void;
  onClose: () => void;
  onSubmit: () => void;
}

export const CreateExerciseModal: React.FC<CreateExerciseModalProps> = ({
  visible,
  routineTitle,
  exName,
  exSets,
  exReps,
  onChangeName,
  onChangeSets,
  onChangeReps,
  onClose,
  onSubmit,
}) => {
  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View className="flex-1 bg-slate-950/90 justify-center items-center p-4 md:p-6">
        <View className="bg-slate-900 rounded-3xl p-6 w-full max-w-sm border border-slate-800">
          <View className="flex-row justify-between items-center mb-2">
            <Text className="text-slate-50 text-lg font-bold">Novo Exercício</Text>
            <TouchableOpacity className="min-h-[44px] min-w-[44px] items-center justify-center rounded-xl hover:bg-slate-800 transition-all duration-300" onPress={onClose} accessibilityLabel="Fechar novo exercício">
              <X className="text-slate-400" size={20} />
            </TouchableOpacity>
          </View>
          {routineTitle ? <Text className="text-blue-400 text-xs font-semibold mb-4">{routineTitle}</Text> : null}

          <Text className="text-slate-400 text-xs font-semibold mb-2">Nome do Exercício</Text>
          <TextInput
            className="bg-slate-950 text-slate-50 rounded-2xl px-4 min-h-[44px] mb-4 border border-slate-800"
            placeholder="Ex: Supino Reto"
            placeholderTextColor="#94a3b8"
            value={exName}
            onChangeText={onChangeName}
          />

          <View className="flex-row gap-4 mb-4">
            <View className="flex-1 min-w-0">
              <Text className="text-slate-400 text-xs font-semibold mb-2">Séries</Text>
              <TextInput className="bg-slate-950 text-slate-50 rounded-2xl px-4 min-h-[44px] border border-slate-800 tabular-nums w-full" keyboardType="numeric" value={exSets} onChangeText={onChangeSets} />
            </View>
            <View className="flex-1 min-w-0">
              <Text className="text-slate-400 text-xs font-semibold mb-2">Reps</Text>
              <TextInput className="bg-slate-950 text-slate-50 rounded-2xl px-4 min-h-[44px] border border-slate-800 tabular-nums w-full" keyboardType="numeric" value={exReps} onChangeText={onChangeReps} />
            </View>
          </View>

          <TouchableOpacity className="bg-blue-600 hover:bg-blue-500 rounded-2xl min-h-[44px] items-center justify-center py-2 transition-all duration-300" onPress={onSubmit} activeOpacity={0.85}>
            <Text className="text-white font-bold text-sm">Salvar Exercício</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};
