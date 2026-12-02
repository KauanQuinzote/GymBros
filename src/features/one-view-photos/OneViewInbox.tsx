import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Pressable, View } from 'react-native';
import { Text } from '../../shared/components/ui';
import { isSupabaseConfigured } from '../../shared/services/supabaseClient';
import { useAuth } from '../auth';
import { listReceivedOneViewPhotos, type ReceivedOneViewPhoto } from './receivedOneViewPhotos';

import { OneViewViewerScreen } from './OneViewViewerScreen';
import { consumeOneViewPhoto, openOneViewPhoto } from './viewOneViewPhoto';

import { isOneViewBackendUnavailable } from './oneViewBackendError';

export function OneViewInbox() {
  const { activeProfile, profiles } = useAuth();
  if (!isSupabaseConfigured || !activeProfile) return null;
  return <Inbox key={activeProfile.id} recipientId={activeProfile.id} profiles={profiles} />;
}

interface InboxProps {
  recipientId: string;
  profiles: readonly { id: string; name: string }[];
}

function Inbox({ recipientId, profiles }: InboxProps) {
  const [photos, setPhotos] = useState<ReceivedOneViewPhoto[]>([]);
  const [error, setError] = useState<'unavailable' | 'retry' | null>(null);
  const request = useRef(0);
  const [opening, setOpening] = useState(false);
  const [openFailed, setOpenFailed] = useState(false);
  const [viewer, setViewer] = useState<Awaited<ReturnType<typeof openOneViewPhoto>> | null>(null);
  const activeDelivery = useRef<string | null>(null);
  const mounted = useRef(false);

  const refresh = useCallback(async () => {
    const version = ++request.current;
    try {
      const received = await listReceivedOneViewPhotos(recipientId);
      if (request.current === version) {
        setPhotos(received);
        setError(null);
      }
    } catch (cause) {
      if (request.current === version) setError(isOneViewBackendUnavailable(cause) ? 'unavailable' : 'retry');
    }
  }, [recipientId]);

  const consume = useCallback(async (id: string) => {
    try {
      await consumeOneViewPhoto(id);
    } catch {
      // A abertura já foi reservada no servidor e não pode ser repetida.
    }
  }, []);

  const closeViewer = useCallback(() => {
    const id = activeDelivery.current;
    if (!id) return;
    activeDelivery.current = null;
    setViewer(null);
    void consume(id);
  }, [consume]);

  async function openPhoto(id: string) {
    if (activeDelivery.current) return;
    activeDelivery.current = id;
    setOpening(true);
    setOpenFailed(false);
    try {
      const session = await openOneViewPhoto(id);
      if (!mounted.current || AppState.currentState === 'background' || AppState.currentState === 'inactive') {
        activeDelivery.current = null;
        await consume(id);
      } else {
        ++request.current;
        setViewer(session);
        setPhotos((items) => items.filter((photo) => photo.id !== id));
      }
    } catch {
      activeDelivery.current = null;
      if (mounted.current) {
        setOpenFailed(true);
        void refresh();
      }
    } finally {
      if (mounted.current) setOpening(false);
    }
  }

  useEffect(() => {
    mounted.current = true;
    void refresh();
    const poll = setInterval(() => {
      if (AppState.currentState !== 'background' && AppState.currentState !== 'inactive') void refresh();
    }, 30_000);
    const foreground = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh();
    });
    return () => {
      mounted.current = false;
      const id = activeDelivery.current;
      if (id) void consume(id);
      ++request.current;
      clearInterval(poll);
      foreground.remove();
    };
  }, [refresh, consume]);

  if (!photos.length && !error && !openFailed && !viewer) return null;

  return (
    <View className="gap-2 rounded-2xl border border-slate-800 bg-slate-900 p-4">
      <Text accessibilityRole="header" className="font-semibold text-slate-50">Fotos recebidas</Text>
      {photos.map(({ id, sender_id }) => (
        <View key={id} className="gap-1">
          <Text className="text-slate-200">{profiles.find((profile) => profile.id === sender_id)?.name ?? 'Um bro'} enviou uma foto de visualização única.</Text>
          <Pressable accessibilityRole="button" disabled={opening || viewer !== null} onPress={() => void openPhoto(id)}>
            <Text className="py-2 text-blue-400">Abrir foto</Text>
          </Pressable>
        </View>
      ))}
      {viewer && <OneViewViewerScreen url={viewer.url} deadline={viewer.deadline} onClose={closeViewer} />}
      {openFailed && (
        <Text accessibilityRole="alert" className="text-[#FF453A]">Esta foto não pôde ser aberta.</Text>
      )}
      {error === 'unavailable' && (
        <Text className="text-slate-400">As fotos de visualização única ainda não estão habilitadas no servidor.</Text>
      )}
      {error === 'retry' && (
        <Pressable accessibilityRole="button" onPress={() => void refresh()}>
          <Text className="py-2 text-blue-400">Tentar novamente</Text>
        </Pressable>
      )}
    </View>
  );
}
