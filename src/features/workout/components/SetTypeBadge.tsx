import React from 'react';
import { View } from 'react-native';
import { Text } from '../../../shared/components/ui';
import { SetType } from '../../../shared/types';
import { SET_TYPE_META } from '../domain/setTypes';

const BADGE_TONE: Record<SetType, string> = {
  normal: 'bg-slate-800 text-slate-300',
  warmup: 'bg-slate-700 text-slate-300',
  feeder: 'bg-slate-700 text-slate-300',
  dropset: 'bg-yellow-300/15 text-yellow-300',
  biset: 'bg-cyan-400/15 text-cyan-400',
};

interface SetTypeBadgeProps {
  setType?: SetType;
}

/** Pill badge minimalista (W, F, D, B). Séries normais não exibem badge. */
export const SetTypeBadge: React.FC<SetTypeBadgeProps> = ({ setType = 'normal' }) => {
  const meta = SET_TYPE_META[setType];
  if (!meta.badge) return null;
  const [bg, fg] = BADGE_TONE[setType].split(' ');

  return (
    <View
      accessibilityLabel={`Série ${meta.label}`}
      className={`${bg} rounded-full min-w-[20px] h-5 px-1.5 items-center justify-center`}
    >
      <Text className={`${fg} text-[10px] font-bold`}>{meta.badge}</Text>
    </View>
  );
};
