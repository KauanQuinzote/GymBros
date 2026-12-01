import React from 'react';
import { View } from 'react-native';
import { Text } from './ui';
import { avatarTone } from '../theme/avatarTone';

interface AvatarProps {
  initials?: string | null;
  color?: string | null;
  size?: number;
  online?: boolean;
  accessibilityLabel?: string;
}

/** Avatar de iniciais (padrão 07): tons da cor do bro, iniciais em Barlow e ponto verde de presença. */
export const Avatar: React.FC<AvatarProps> = ({ initials, color, size = 40, online = false, accessibilityLabel }) => {
  const tone = avatarTone(color);
  return (
    <View accessibilityLabel={accessibilityLabel} style={{ width: size, height: size }}>
      <View
        style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: tone.background }}
        className="items-center justify-center"
      >
        <Text className="font-num" style={{ color: tone.foreground, fontSize: Math.round(size * 0.42), letterSpacing: 0.4 }}>
          {(initials || '?').slice(0, 2).toUpperCase()}
        </Text>
      </View>
      {online && (
        <View
          testID="avatar-online-dot"
          style={{ width: Math.max(10, size * 0.26), height: Math.max(10, size * 0.26), borderRadius: 999 }}
          className="absolute -right-0.5 -bottom-0.5 bg-green-500 border-2 border-slate-950"
        />
      )}
    </View>
  );
};
