import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../auth';
import { useCommunity } from '../../communities';
import {
  AnalyticsDataset,
  ComparisonStatsRepository,
  ComparisonStatsResult,
  WorkoutAnalyticsRepository,
  buildComparisonRows,
  computeComparisonMetrics,
} from '../../workout';

export type ComparisonRemoteStatus = 'loading' | 'ready' | 'unavailable' | 'error';

/**
 * Seus números vêm do aparelho (mesmos dados da Evolução); as referências do grupo e do app,
 * da RPC agregada (ADR 007). Uma falha remota nunca esconde os seus números.
 */
export const useComparison = (now: Date = new Date()) => {
  const { activeProfile } = useAuth();
  const { activeCommunity } = useCommunity();
  const [dataset, setDataset] = useState<AnalyticsDataset | null>(null);
  const [remote, setRemote] = useState<ComparisonStatsResult | null>(null);
  const [attempt, setAttempt] = useState(0);
  const communityId = activeCommunity?.id ?? null;
  const nowKey = now.toDateString();

  useEffect(() => {
    if (!activeProfile) return;
    let alive = true;
    WorkoutAnalyticsRepository.load(activeProfile.id).then((d) => alive && setDataset(d));
    return () => { alive = false; };
  }, [activeProfile?.id]);

  useEffect(() => {
    let alive = true;
    setRemote(null);
    ComparisonStatsRepository.load(communityId).then((r) => alive && setRemote(r));
    return () => { alive = false; };
  }, [communityId, attempt]);

  const mine = useMemo(
    () => (dataset ? computeComparisonMetrics(dataset.sessions, dataset.routines, now) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dataset, nowKey]
  );

  const ready = remote?.ok ? remote : null;
  const rows = useMemo(() => (mine ? buildComparisonRows(mine, ready?.app ?? null, ready?.group ?? null) : []), [mine, ready]);
  const status: ComparisonRemoteStatus = remote === null ? 'loading' : remote.ok ? 'ready' : remote.reason;

  return {
    isLoading: mine === null,
    status,
    rows,
    appCount: ready?.app.n ?? null,
    group: activeCommunity ? { name: activeCommunity.name, count: ready?.group?.n ?? null } : null,
    retry: useCallback(() => setAttempt((a) => a + 1), []),
  };
};
