/**
 * @jest-environment jsdom
 */
import { act, renderHook } from '@testing-library/react';
import { useWorkoutFinish } from '../hooks/useWorkoutFinish';
import { CelebrationGate } from '../../gamification';

const result = { broPointsEarned: 150, newAchievements: [], achievementPoints: 0 };

describe('useWorkoutFinish', () => {
  beforeEach(() => CelebrationGate.resetForTests());

  it('segura a celebração enquanto o resumo está aberto e libera ao fechar', async () => {
    const onShowSummary = jest.fn();
    const onClose = jest.fn();
    const { result: hook } = renderHook(() =>
      useWorkoutFinish({ finishWorkout: jest.fn().mockResolvedValue(result), onShowSummary, onClose })
    );

    await act(async () => { await hook.current.complete(); });
    expect(CelebrationGate.isHeld()).toBe(true);
    expect(onShowSummary).toHaveBeenCalledWith(result);
    expect(hook.current.finishResult).toEqual(result);

    act(() => hook.current.confirm());
    expect(CelebrationGate.isHeld()).toBe(false);
    expect(onClose).toHaveBeenCalled();
  });

  it('libera se concluir o treino falhar', async () => {
    const { result: hook } = renderHook(() =>
      useWorkoutFinish({ finishWorkout: jest.fn().mockRejectedValue(new Error('x')), onShowSummary: jest.fn(), onClose: jest.fn() })
    );
    await act(async () => { await expect(hook.current.complete()).rejects.toThrow('x'); });
    expect(CelebrationGate.isHeld()).toBe(false);
  });

  it('libera se a tela sair com o resumo aberto', async () => {
    const { result: hook, unmount } = renderHook(() =>
      useWorkoutFinish({ finishWorkout: jest.fn().mockResolvedValue(result), onShowSummary: jest.fn(), onClose: jest.fn() })
    );
    await act(async () => { await hook.current.complete(); });
    unmount();
    expect(CelebrationGate.isHeld()).toBe(false);
  });
});
