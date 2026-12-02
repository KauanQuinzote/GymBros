import React from 'react';
import { BroProfile } from '../../../../shared/types';
import { useToday } from '../../../../shared/hooks/useToday';
import { streakStatus } from '../../../auth/domain/streakStatus';
import { useWeekActivity } from '../../hooks/useWeekActivity';
import { markStreakDays } from '../../utils/markStreakDays';
import { WeekStreakCard } from './WeekStreakCard';

interface HomeStreakSectionProps {
  profile: BroProfile;
  /** Muda quando um treino começa ou termina, para reler o histórico. */
  refreshKey?: unknown;
}

/** Sequência da Home: valor que ainda vale hoje, atualizado na virada do dia. */
export const HomeStreakSection: React.FC<HomeStreakSectionProps> = ({ profile, refreshKey }) => {
  const today = useToday();
  const weekDays = useWeekActivity(profile.id, refreshKey);
  const status = streakStatus(profile.streak, profile.last_workout_date, today);
  return <WeekStreakCard streak={status.days} trainedToday={status.trainedToday} days={markStreakDays(weekDays, status, today)} />;
};
