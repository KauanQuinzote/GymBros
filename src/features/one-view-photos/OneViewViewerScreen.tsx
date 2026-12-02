import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Image, Modal, Pressable, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Text } from '../../shared/components/ui';

interface ViewerProps {
  url: string;
  deadline: number;
  onClose: () => void;
}

export function OneViewViewerScreen({ url, deadline, onClose }: ViewerProps) {
  const [remaining, setRemaining] = useState(() => Math.max(0, deadline - Date.now()));
  const closed = useRef(false);
  const close = useCallback(() => {
    if (closed.current) return;
    closed.current = true;
    setRemaining(0);
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (AppState.currentState === 'background' || AppState.currentState === 'inactive') {
      close();
      return;
    }
    const timeout = setTimeout(close, Math.max(0, deadline - Date.now()));
    const interval = setInterval(() => {
      if (!closed.current) setRemaining(Math.max(0, deadline - Date.now()));
    }, 100);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') close();
    });
    return () => {
      clearTimeout(timeout);
      clearInterval(interval);
      subscription.remove();
    };
  }, [deadline, close]);

  if (remaining <= 0) return null;

  return (
    <Modal onRequestClose={close}>
      <View className="flex-1 justify-center gap-4 bg-[#0A0D14] px-6">
        <View className="flex-row items-center justify-between">
          <View accessibilityLabel={`${Math.ceil(remaining / 1000)} segundos restantes`}>
            <Svg width={32} height={32} viewBox="0 0 32 32">
              <Circle cx={16} cy={16} r={13} fill="none" stroke="#262F42" strokeWidth={3} />
              <Circle cx={16} cy={16} r={13} fill="none" stroke="#0A84FF" strokeWidth={3}
                strokeDasharray={[82 * Math.min(1, remaining / 10000), 82]}
                rotation={-90} originX={16} originY={16} />
            </Svg>
          </View>
          <Pressable accessibilityRole="button" className="p-3" onPress={close}>
            <Text className="font-semibold text-[#F8FAFC]">Fechar</Text>
          </Pressable>
        </View>
        <Image
          accessibilityLabel="Foto de visualização única"
          source={{ uri: url, cache: 'reload' }}
          resizeMode="contain"
          onError={close}
          style={{ width: '100%', flex: 1 }}
        />
      </View>
    </Modal>
  );
}
