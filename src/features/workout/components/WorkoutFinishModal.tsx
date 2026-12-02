import React from 'react';
import { Modal, View, TouchableOpacity } from 'react-native';
import { Text } from '../../../shared/components/ui';
import { Award, Target, Trophy, Zap } from 'lucide-react-native';
import { Achievement, AchievementStatus } from '../../gamification';

interface WorkoutFinishModalProps {
  visible: boolean;
  earnedPoints: number;
  /** Resumo do cardio realizado no treino (ex.: "Cardio: 30 min · 5 km"). */
  cardioSummaryText?: string;
  /** Conquistas desbloqueadas por este treino (a celebração aparece depois de fechar). */
  newAchievements?: Achievement[];
  achievementPoints?: number;
  /** Meta mais perto de desbloquear. */
  nextAchievement?: AchievementStatus | null;
  onConfirm: () => void;
}

const fmt = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });

export const WorkoutFinishModal: React.FC<WorkoutFinishModalProps> = ({
  visible,
  earnedPoints,
  cardioSummaryText,
  newAchievements = [],
  achievementPoints = 0,
  nextAchievement = null,
  onConfirm,
}) => {
  const unlockedCount = newAchievements.length;
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View className="flex-1 bg-slate-950/90 justify-center items-center p-5">
        <View className="bg-slate-900 rounded-3xl p-6 items-center w-full max-w-[320px] border border-slate-800">
          <View className="w-16 h-16 rounded-full bg-amber-400/15 justify-center items-center mb-4">
            <Award className="text-amber-400" size={32} />
          </View>
          <Text className="text-slate-50 text-2xl font-extrabold text-center">Treino Concluído</Text>
          <Text className="text-slate-400 text-sm mt-1 text-center">
            Seus dados e pontos foram atualizados.
          </Text>

          <View className="flex-row items-center bg-amber-400/15 border border-amber-400 px-4 py-2.5 rounded-2xl gap-2 my-5">
            <Zap className="text-amber-400" size={20} />
            <Text className="text-amber-400 text-2xl font-num tabular-nums">
              +{earnedPoints} Bro Points
            </Text>
          </View>

          {cardioSummaryText && (
            <Text className="text-emerald-400 text-sm font-semibold text-center mb-4 tabular-nums">
              {cardioSummaryText}
            </Text>
          )}

          {unlockedCount > 0 && (
            <View className="w-full flex-row items-center gap-3 bg-slate-950/60 border border-slate-800 rounded-2xl px-4 py-3 mb-3">
              <Trophy color="#FFD60A" size={20} />
              <View className="flex-1">
                <Text className="text-slate-50 text-[15px] font-semibold">
                  {unlockedCount === 1 ? '1 nova conquista' : `${unlockedCount} novas conquistas`}
                </Text>
                {achievementPoints > 0 && <Text className="text-amber-400 text-[13px] font-num">+{achievementPoints} pts de conquistas</Text>}
              </View>
            </View>
          )}

          {nextAchievement && (
            <View className="w-full flex-row items-center gap-3 px-1 mb-4">
              <Target color="#94A3B8" size={18} />
              <Text className="flex-1 text-slate-400 text-[13px]" numberOfLines={1}>{`Próxima: ${nextAchievement.achievement.name}`}</Text>
              <Text className="text-slate-300 text-[13px] font-num tabular-nums">
                {`${fmt(nextAchievement.progress)} de ${fmt(nextAchievement.achievement.required_progress)}`}
              </Text>
            </View>
          )}

          <TouchableOpacity
            accessibilityRole="button"
            className="bg-emerald-500 w-full min-h-[44px] rounded-2xl items-center justify-center"
            onPress={onConfirm}
            activeOpacity={0.8}
          >
            <Text className="text-white font-bold text-sm">Concluir & Salvar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};
