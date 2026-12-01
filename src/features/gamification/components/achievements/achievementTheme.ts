import { AchievementCategory, AchievementStatus, TIER_LABELS } from '../../domain/achievements';

export const CATEGORY_META: Record<AchievementCategory, { label: string; color: string }> = {
  strength: { label: 'Força', color: '#0A84FF' },
  consistency: { label: 'Constância', color: '#FF9F0A' },
  cardio: { label: 'Cardio', color: '#30D158' },
  challenges: { label: 'Desafios', color: '#FFD60A' },
  social: { label: 'Social', color: '#64D2FF' },
};

export const CATEGORY_ORDER: AchievementCategory[] = ['strength', 'consistency', 'cardio', 'challenges', 'social'];

/** Rótulo do nível: Bronze, Prata... ou "Especial" para conquistas avulsas. */
export const tierLabel = (status: AchievementStatus, tierCount: number): string =>
  tierCount === 1 ? 'Especial' : TIER_LABELS[status.achievement.tier - 1] ?? `Nível ${status.achievement.tier}`;

/** Cor com transparência (hex de 8 dígitos) para fundos sutis. */
export const tint = (hex: string, alpha = 0.15): string =>
  `${hex}${Math.round(alpha * 255).toString(16).padStart(2, '0')}`;

const number = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });

/** "9 de 10" para a barra de progresso de uma meta. */
export const progressText = (status: AchievementStatus): string =>
  `${number(status.progress)} de ${number(status.achievement.required_progress)}`;

export const formatUnlockDate = (iso?: string): string =>
  iso ? new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }) : '';
