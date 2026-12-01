import React, { useEffect, useState } from 'react';
import { useAuth } from '../../../auth/context/AuthContext';
import { Achievement } from '../../domain/achievements';
import { AchievementService } from '../../services/AchievementService';
import { CelebrationGate } from '../../services/CelebrationGate';
import { AchievementCelebration } from './AchievementCelebration';

/**
 * Montado na raiz do app: guarda as conquistas desbloqueadas do perfil ativo e as celebra
 * quando nenhuma outra tela segura o foco (ver CelebrationGate).
 */
export const AchievementCelebrationHost: React.FC = () => {
  const { activeProfile } = useAuth();
  const profileId = activeProfile?.id;
  const [queue, setQueue] = useState<Achievement[]>([]);
  const [held, setHeld] = useState(CelebrationGate.isHeld());

  useEffect(() => CelebrationGate.subscribe(setHeld), []);

  useEffect(() => {
    setQueue([]);
    if (!profileId) return;
    // Cálculo inicial ao entrar: o histórico existente não deve virar conquista nova depois.
    AchievementService.ensureBaseline(profileId).catch((error) =>
      console.warn('[Conquistas] Falha no cálculo inicial:', error)
    );
    return AchievementService.subscribe((event) => {
      if (event.type === 'unlocked' && event.profileId === profileId) {
        setQueue((current) => [...current, ...event.achievements]);
      }
    });
  }, [profileId]);

  if (held || queue.length === 0) return null;
  // key: um lote novo que chegue depois recomeça o carrossel do início.
  return <AchievementCelebration key={queue[0].id} achievements={queue} onDone={() => setQueue([])} />;
};
