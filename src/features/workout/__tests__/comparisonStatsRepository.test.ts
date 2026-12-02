import { supabase } from '../../../shared/services/supabaseClient';
import { ComparisonStatsRepository } from '../services/comparisonStatsRepository';

jest.mock('../../../shared/services/supabaseClient', () => ({
  supabase: { rpc: jest.fn() },
}));

const rpc = jest.mocked(supabase!.rpc);
const deciles = [1, 2, 3, 4, 5, 6, 7, 8, 9];

describe('ComparisonStatsRepository', () => {
  beforeEach(() => rpc.mockReset());

  it('should call the aggregated RPC with the active community', async () => {
    rpc.mockResolvedValue({
      data: {
        population: { n: 42, metrics: { workouts_per_week: { n: 42, deciles }, cardio_minutes: null } },
        community: { n: 5, metrics: { workouts_per_week: { n: 5, deciles } } },
      },
      error: null,
    } as never);

    const result = await ComparisonStatsRepository.load('c-1');

    expect(rpc).toHaveBeenCalledWith('get_comparison_stats', { p_community_id: 'c-1' });
    expect(result).toEqual({
      ok: true,
      app: { n: 42, metrics: { workouts_per_week: { n: 42, deciles }, cardio_minutes: null } },
      group: { n: 5, metrics: { workouts_per_week: { n: 5, deciles } } },
    });
  });

  it('should send null when there is no active community', async () => {
    rpc.mockResolvedValue({ data: { population: { n: 10, metrics: {} }, community: null }, error: null } as never);
    const result = await ComparisonStatsRepository.load(null);
    expect(rpc).toHaveBeenCalledWith('get_comparison_stats', { p_community_id: null });
    expect(result).toEqual({ ok: true, app: { n: 10, metrics: {} }, group: null });
  });

  it('should return an error result instead of throwing when the RPC fails', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'network' } } as never);
    await expect(ComparisonStatsRepository.load('c-1')).resolves.toEqual({ ok: false, reason: 'error' });
    rpc.mockRejectedValue(new Error('offline'));
    await expect(ComparisonStatsRepository.load('c-1')).resolves.toEqual({ ok: false, reason: 'error' });
  });

  it('should reject a payload that does not match the expected shape', async () => {
    rpc.mockResolvedValue({ data: { population: { n: 10, metrics: { workouts_per_week: { n: 10, deciles: [1, 2] } } } }, error: null } as never);
    await expect(ComparisonStatsRepository.load(null)).resolves.toEqual({ ok: false, reason: 'error' });
  });
});
