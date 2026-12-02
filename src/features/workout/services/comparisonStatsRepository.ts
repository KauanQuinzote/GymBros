import { z } from 'zod';
import { supabase } from '../../../shared/services/supabaseClient';
import { COMPARISON_METRICS, ComparisonReference } from '../domain/comparison';

const DistributionSchema = z.object({ n: z.number().int().nonnegative(), deciles: z.array(z.number()).length(9) }).nullable();
const ReferenceSchema = z.object({
  n: z.number().int().nonnegative(),
  metrics: z.object(Object.fromEntries(COMPARISON_METRICS.map((m) => [m, DistributionSchema.optional()]))),
});
const PayloadSchema = z.object({ population: ReferenceSchema, community: ReferenceSchema.nullable().optional() });

export type ComparisonStatsResult =
  | { ok: true; app: ComparisonReference; group: ComparisonReference | null }
  | { ok: false; reason: 'unavailable' | 'error' };

/**
 * Repository Pattern: referências agregadas (decis por métrica) do app e da comunidade ativa.
 * Só a RPC `get_comparison_stats` toca dados de outros perfis (ADR 007). Nunca lança.
 */
export const ComparisonStatsRepository = {
  async load(communityId: string | null): Promise<ComparisonStatsResult> {
    if (!supabase) return { ok: false, reason: 'unavailable' };
    try {
      const { data, error } = await supabase.rpc('get_comparison_stats', { p_community_id: communityId });
      if (error) return { ok: false, reason: 'error' };
      const parsed = PayloadSchema.safeParse(data);
      if (!parsed.success) return { ok: false, reason: 'error' };
      const { population, community } = parsed.data;
      return { ok: true, app: population as ComparisonReference, group: (community ?? null) as ComparisonReference | null };
    } catch {
      return { ok: false, reason: 'error' };
    }
  },
};
