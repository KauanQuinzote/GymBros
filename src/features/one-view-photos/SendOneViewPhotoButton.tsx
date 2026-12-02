import React, { useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '../../shared/components/ui';
import { isSupabaseConfigured } from '../../shared/services/supabaseClient';
import { OneViewCameraModal } from './OneViewCameraModal';
import { sendOneViewCommunityPhoto, sendOneViewPhoto } from './supabasePhotoSender';
import type { CapturedPhoto } from './photoCapture';

interface PhotoTarget {
  kind: 'individual' | 'community';
  id: string;
}

export function SendOneViewPhotoButton({ recipientId, communityId }: {
  recipientId: string | null;
  communityId: string | null;
}) {
  const [target, setTarget] = useState<PhotoTarget | null>(null);
  const selection: PhotoTarget | null = recipientId
    ? { kind: 'individual', id: recipientId }
    : communityId ? { kind: 'community', id: communityId } : null;
  const attempt = useRef<{ photo: CapturedPhoto; id: string } | null>(null);

  if (!isSupabaseConfigured || !selection) {
    return (
      <View className="gap-1 rounded-2xl border border-slate-800 bg-slate-900 p-4">
        <Text className="font-semibold text-slate-50">Enviar foto de visualização única</Text>
        <Text className="text-sm text-slate-400">
          {isSupabaseConfigured
            ? 'Entre em uma comunidade para enviar fotos para Todos.'
            : 'Configure a conexão com o Supabase para enviar fotos.'}
        </Text>
      </View>
    );
  }

  return (
    <>
      <Pressable
        accessibilityRole="button"
        className="min-h-[48px] justify-center rounded-2xl border border-slate-700 px-4"
        onPress={() => {
          attempt.current = null;
          setTarget(selection);
        }}
      >
        <Text className="font-semibold text-blue-400">Enviar foto de visualização única</Text>
      </Pressable>
      {target && (
        <OneViewCameraModal
          onCancel={() => setTarget(null)}
          onConfirm={(photo) => {
            if (attempt.current?.photo !== photo) {
              const nonce = Math.random().toString(36).slice(2).padEnd(12, '0');
              attempt.current = { photo, id: Date.now().toString(36) + '-' + nonce };
            }
            return target.kind === 'community'
              ? sendOneViewCommunityPhoto(target.id, attempt.current.id, photo)
              : sendOneViewPhoto(target.id, attempt.current.id, photo);
          }}
        />
      )}
    </>
  );
}
