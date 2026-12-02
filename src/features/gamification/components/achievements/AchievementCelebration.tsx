import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Platform, TouchableOpacity, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Text } from '../../../../shared/components/ui';
import { ACHIEVEMENT_TRACKS, Achievement, TIER_LABELS } from '../../domain/achievements';
import { AchievementIcon } from './AchievementIcon';
import { CATEGORY_META, tint } from './achievementTheme';

interface AchievementCelebrationProps {
  achievements: Achievement[];
  onDone: () => void;
}

const vibrate = () => {
  if (Platform.OS === 'web') return;
  try {
    Promise.resolve(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)).catch(() => undefined);
  } catch {
    // Sem suporte a vibração: segue sem feedback tátil.
  }
};

const tierText = (a: Achievement) =>
  (ACHIEVEMENT_TRACKS.find((t) => t.id === a.track_id)?.tiers.length ?? 1) === 1 ? 'Especial' : TIER_LABELS[a.tier - 1];

/** Celebração em tela cheia, uma conquista por vez: selo crescendo com brilho e vibração de sucesso. */
export const AchievementCelebration: React.FC<AchievementCelebrationProps> = ({ achievements, onDone }) => {
  const [index, setIndex] = useState(0);
  const scale = useRef(new Animated.Value(0.6)).current;
  const glow = useRef(new Animated.Value(0)).current;
  const current = achievements[Math.min(index, achievements.length - 1)];
  const isLast = index >= achievements.length - 1;

  useEffect(() => {
    scale.setValue(0.6);
    glow.setValue(0);
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, friction: 5, tension: 80, useNativeDriver: Platform.OS !== 'web' }),
      Animated.timing(glow, { toValue: 1, duration: 700, easing: Easing.out(Easing.quad), useNativeDriver: Platform.OS !== 'web' }),
    ]).start();
    vibrate();
  }, [index, scale, glow]);

  if (!current) return null;
  const { color, label } = CATEGORY_META[current.category];
  const next = () => (isLast ? onDone() : setIndex((i) => i + 1));

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onDone}>
      <View className="flex-1 bg-slate-950/95 items-center justify-center p-6">
        <View className="w-full max-w-sm items-center">
          <View className="w-44 h-44 items-center justify-center mb-6">
            <Animated.View
              style={{ position: 'absolute', width: 176, height: 176, borderRadius: 88, backgroundColor: tint(color, 0.18), opacity: glow, transform: [{ scale: glow }] }}
            />
            <Animated.View
              style={{ width: 112, height: 112, borderRadius: 56, borderWidth: 2, borderColor: color, backgroundColor: tint(color, 0.12), alignItems: 'center', justifyContent: 'center', transform: [{ scale }] }}
            >
              <AchievementIcon name={current.icon_name} color={color} size={48} />
            </Animated.View>
          </View>
          <Text className="text-[11px] font-semibold uppercase tracking-widest" style={{ color }}>Conquista desbloqueada</Text>
          <Text accessibilityRole="header" className="text-slate-50 text-[28px] leading-9 font-bold text-center mt-2">{current.name}</Text>
          <Text className="text-slate-400 text-[13px] mt-1">{label} · {tierText(current)}</Text>
          <Text className="text-slate-300 text-[15px] text-center mt-3">{current.description}</Text>
          <Text className="text-amber-400 text-xl font-num font-semibold mt-5">+{current.points_reward} Bro Points</Text>
          {achievements.length > 1 && (
            <Text className="text-slate-500 text-[13px] font-num tabular-nums mt-4">{index + 1} de {achievements.length}</Text>
          )}
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={isLast ? 'Continuar' : 'Próxima'}
            onPress={next}
            activeOpacity={0.85}
            className="w-full min-h-[48px] rounded-2xl items-center justify-center bg-blue-500 mt-6"
          >
            <Text className="text-white font-semibold text-[15px]">{isLast ? 'Continuar' : 'Próxima'}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};
