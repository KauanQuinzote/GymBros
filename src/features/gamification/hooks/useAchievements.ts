import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../auth/context/AuthContext';
import {
  AchievementsSummary,
  computeAchievementStats,
  evaluateAchievements,
  summarizeAchievements,
} from '../domain/achievements';
import { AchievementStateRepository } from '../repositories/AchievementStateRepository';
import { AchievementInputLoader } from '../services/AchievementInputLoader';
import { AchievementService } from '../services/AchievementService';

export interface AchievementsView {
  summary: AchievementsSummary | null;
  /** Conquistas que o histórico já merecia no cálculo inicial; só na primeira visita à aba. */
  baselineCount: number;
}

/**
 * Estado da tela de conquistas do perfil ativo. Ao abrir, avalia o histórico (o cálculo inicial
 * acontece aqui na primeira vez) e recarrega a cada desbloqueio avisado pelo serviço.
 */
export const useAchievements = (): AchievementsView => {
  const { activeProfile, addBroPoints } = useAuth();
  const [view, setView] = useState<AchievementsView>({ summary: null, baselineCount: 0 });
  const grantRef = useRef(addBroPoints);
  grantRef.current = addBroPoints;
  const profileId = activeProfile?.id;

  useEffect(() => {
    if (!profileId) return;
    let alive = true;

    const refresh = async (evaluate: boolean) => {
      const input = await AchievementInputLoader.load(profileId);
      if (evaluate) await AchievementService.sync(profileId, input, (p) => grantRef.current(p));
      const notice = evaluate ? await AchievementService.takeBaselineNotice(profileId) : 0;
      const state = await AchievementStateRepository.get(profileId);
      const summary = summarizeAchievements(evaluateAchievements(computeAchievementStats(input), state.unlocked));
      if (!alive) return;
      setView((prev) => ({ summary, baselineCount: notice || prev.baselineCount }));
    };
    const fail = (error: unknown) => console.warn('[Conquistas] Falha ao carregar conquistas:', error);

    refresh(true).catch(fail);
    const unsubscribe = AchievementService.subscribe((event) => {
      if (event.profileId === profileId && event.type === 'unlocked') refresh(false).catch(fail);
    });
    return () => {
      alive = false;
      unsubscribe();
    };
  }, [profileId]);

  return view;
};
