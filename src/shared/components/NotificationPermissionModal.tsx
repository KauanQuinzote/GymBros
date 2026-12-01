import React from 'react';
import { Modal, TouchableOpacity, View } from 'react-native';
import { Text } from './ui';
import { Bell } from 'lucide-react-native';

interface NotificationPermissionModalProps {
  visible: boolean;
  onAccept: () => void;
  onDecline: () => void;
}

export const NotificationPermissionModal: React.FC<NotificationPermissionModalProps> = ({
  visible,
  onAccept,
  onDecline,
}) => (
  <Modal visible={visible} transparent animationType="fade" onRequestClose={onDecline}>
    <View className="flex-1 bg-slate-950/90 justify-center items-center p-6">
      <View className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-3xl p-6">
        <View className="w-14 h-14 rounded-full bg-blue-600/15 items-center justify-center mb-4">
          <Bell className="text-blue-500" size={28} />
        </View>
        <Text className="text-slate-50 text-lg font-bold">Receber avisos dos Bros</Text>
        <Text className="text-slate-400 text-sm leading-relaxed mt-2 mb-6">
          Permita notificações para saber quando um Bro da sua comunidade iniciar um treino,
          mesmo enquanto o app estiver em segundo plano.
        </Text>
        <View className="gap-3">
          <TouchableOpacity
            accessibilityRole="button"
            className="bg-blue-600 rounded-2xl min-h-[44px] items-center justify-center"
            onPress={onAccept}
            activeOpacity={0.85}
          >
            <Text className="text-white font-bold text-sm">Ativar notificações</Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            className="bg-slate-800 rounded-2xl min-h-[44px] items-center justify-center"
            onPress={onDecline}
            activeOpacity={0.8}
          >
            <Text className="text-slate-300 font-semibold text-sm">Agora não</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  </Modal>
);
