/**
 * @jest-environment jsdom
 */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { WorkoutFinishModal } from '../components/WorkoutFinishModal';
import { ACHIEVEMENTS, emptyAchievementStats, evaluateAchievements } from '../../gamification';

const byId = (id: string) => ACHIEVEMENTS.find((a) => a.id === id)!;
const nextGoal = evaluateAchievements({ ...emptyAchievementStats(), workouts_completed: 9 }, {}).find(
  (s) => s.achievement.id === 'consistency-workouts-10'
)!;

describe('WorkoutFinishModal - conquistas', () => {
  it('mostra quantas conquistas o treino desbloqueou e os pontos extras', () => {
    render(
      <WorkoutFinishModal
        visible
        earnedPoints={185}
        newAchievements={[byId('consistency-workouts-1'), byId('strength-max-weight-40')]}
        achievementPoints={20}
        nextAchievement={null}
        onConfirm={jest.fn()}
      />
    );
    expect(screen.getByText('2 novas conquistas')).toBeTruthy();
    expect(screen.getByText('+20 pts de conquistas')).toBeTruthy();
  });

  it('mostra a próxima conquista mais perto', () => {
    render(
      <WorkoutFinishModal visible earnedPoints={185} newAchievements={[]} achievementPoints={0} nextAchievement={nextGoal} onConfirm={jest.fn()} />
    );
    expect(screen.getByText('Próxima: Dez Treinos')).toBeTruthy();
    expect(screen.getByText('9 de 10')).toBeTruthy();
    expect(screen.queryByText(/novas? conquistas?$/)).toBeNull();
  });
});
