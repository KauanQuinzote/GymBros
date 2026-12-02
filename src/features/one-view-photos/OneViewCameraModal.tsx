import React, { useState } from 'react';
import { Image, Modal, Platform, Pressable, View } from 'react-native';
import { Text } from '../../shared/components/ui';
import { captureOneViewPhoto } from './expoPhotoCapture';
import { isOneViewBackendUnavailable } from './oneViewBackendError';
import type { CapturedPhoto } from './photoCapture';

interface OneViewCameraModalProps {
  onCancel: () => void;
  onConfirm: (photo: CapturedPhoto) => Promise<void>;
}

export function OneViewCameraModal({ onCancel, onConfirm }: OneViewCameraModalProps) {
  const [photo, setPhoto] = useState<CapturedPhoto | null>(null);
  const [action, setAction] = useState<'capture' | 'send' | 'sent' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const busy = action !== null;

  async function selectPhoto(source: 'camera' | 'gallery') {
    setAction('capture');
    setError(null);
    try {
      const selected = await captureOneViewPhoto(source);
      if (selected) setPhoto(selected);
    } catch {
      setError('Não foi possível abrir a câmera ou a galeria. Tente novamente.');
    } finally {
      setAction(null);
    }
  }

  async function confirmPhoto() {
    if (!photo || busy) return;
    setAction('send');
    setError(null);
    try {
      await onConfirm(photo);
      setAction('sent');
    } catch (cause) {
      setError(isOneViewBackendUnavailable(cause)
        ? 'O servidor ainda não está habilitado para enviar fotos de visualização única.'
        : 'Não foi possível enviar a foto. Tente novamente.');
      setAction(null);
    }
  }

  return (
    <Modal animationType="slide" onRequestClose={() => { if (!busy || action === 'sent') onCancel(); }}>
      <View className="flex-1 justify-center gap-4 bg-[#0A0D14] px-6">
        <Text accessibilityRole="header" className="text-2xl font-bold text-[#F8FAFC]">
          Foto de visualização única
        </Text>
        {photo && (
          <Image
            accessibilityLabel="Prévia da foto"
            source={{ uri: photo.uri }}
            resizeMode="contain"
            style={{ width: '100%', height: 280 }}
          />
        )}
        {error && <Text accessibilityRole="alert" className="text-[#FF453A]">{error}</Text>}
        {Platform.OS !== 'web' && (
          <Pressable accessibilityRole="button" disabled={busy} onPress={() => void selectPhoto('camera')}>
            <Text className="py-2 font-semibold text-[#0A84FF]">{photo ? 'Tirar outra foto' : 'Tirar foto'}</Text>
          </Pressable>
        )}
        <Pressable accessibilityRole="button" disabled={busy} onPress={() => void selectPhoto('gallery')}>
          <Text className="py-2 font-semibold text-[#0A84FF]">Escolher da galeria</Text>
        </Pressable>
        {photo && (
          <Pressable accessibilityRole="button" disabled={busy} onPress={() => void confirmPhoto()}>
            <Text className="py-2 font-semibold text-[#0A84FF]">
              {action === 'send' ? 'Enviando…' : action === 'sent' ? 'Foto enviada' : 'Confirmar envio'}
            </Text>
          </Pressable>
        )}
        <Pressable accessibilityRole="button" disabled={busy && action !== 'sent'} onPress={onCancel}>
          <Text className="py-2 text-[#F8FAFC]">{action === 'sent' ? 'Fechar' : 'Cancelar'}</Text>
        </Pressable>
      </View>
    </Modal>
  );
}
