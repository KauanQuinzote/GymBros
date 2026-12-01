import React from 'react';
import { Modal, View, TouchableOpacity } from 'react-native';
import { Text, TextInput } from '../../../shared/components/ui';
import { X } from 'lucide-react-native';

interface CreateRoutineModalProps {
  visible: boolean;
  title: string;
  target: string;
  onChangeTitle: (val: string) => void;
  onChangeTarget: (val: string) => void;
  onClose: () => void;
  onSubmit: () => void;
}

export const CreateRoutineModal: React.FC<CreateRoutineModalProps> = ({
  visible,
  title,
  target,
  onChangeTitle,
  onChangeTarget,
  onClose,
  onSubmit,
}) => {
  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View className="flex-1 bg-slate-950/90 justify-center items-center p-4 md:p-6">
        <View className="bg-slate-900 rounded-3xl p-6 w-full max-w-sm border border-slate-800">
          <View className="flex-row justify-between items-center mb-4">
            <Text className="text-slate-50 text-lg font-bold">Nova Ficha</Text>
            <TouchableOpacity className="min-h-[44px] min-w-[44px] items-center justify-center rounded-xl hover:bg-slate-800 transition-all duration-300" onPress={onClose} accessibilityLabel="Fechar nova ficha">
              <X className="text-slate-400" size={20} />
            </TouchableOpacity>
          </View>

          <Text className="text-slate-400 text-xs font-semibold mb-2">Nome da Ficha</Text>
          <TextInput
            className="bg-slate-950 text-slate-50 rounded-2xl px-4 min-h-[44px] mb-4 border border-slate-800"
            placeholder="Ex: Push A"
            placeholderTextColor="#94a3b8"
            value={title}
            onChangeText={onChangeTitle}
          />

          <Text className="text-slate-400 text-xs font-semibold mb-2">Grupo Muscular</Text>
          <TextInput
            className="bg-slate-950 text-slate-50 rounded-2xl px-4 min-h-[44px] mb-4 border border-slate-800"
            placeholder="Ex: Peito e Ombro"
            placeholderTextColor="#94a3b8"
            value={target}
            onChangeText={onChangeTarget}
          />

          <TouchableOpacity
            className="bg-blue-600 hover:bg-blue-500 rounded-2xl min-h-[44px] items-center justify-center py-2 transition-all duration-300"
            onPress={onSubmit}
            activeOpacity={0.85}
          >
            <Text className="text-white font-bold text-sm">Criar Ficha</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};
