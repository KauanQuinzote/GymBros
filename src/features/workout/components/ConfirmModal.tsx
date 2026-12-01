import React from 'react';
import { Modal, View, TouchableOpacity } from 'react-native';
import { Text } from '../../../shared/components/ui';

interface ConfirmModalProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  visible,
  title,
  message,
  confirmLabel,
  onCancel,
  onConfirm,
}) => {
  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View className="flex-1 bg-slate-950/90 justify-center items-center p-4 md:p-6">
        <View className="bg-slate-900 rounded-3xl p-6 w-full max-w-sm border border-slate-800">
          <Text className="text-slate-50 text-lg font-bold">{title}</Text>
          <Text className="text-slate-400 text-sm mt-2 mb-6">{message}</Text>

          <View className="flex-row gap-4">
            <TouchableOpacity
              accessibilityRole="button"
              className="flex-1 bg-slate-800 hover:bg-slate-700 rounded-2xl min-h-[44px] items-center justify-center transition-all duration-300"
              onPress={onCancel}
              activeOpacity={0.8}
            >
              <Text className="text-slate-200 font-semibold text-sm">Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              className="flex-1 bg-rose-500 hover:bg-rose-400 rounded-2xl min-h-[44px] items-center justify-center transition-all duration-300"
              onPress={onConfirm}
              activeOpacity={0.85}
            >
              <Text className="text-white font-bold text-sm">{confirmLabel}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};
