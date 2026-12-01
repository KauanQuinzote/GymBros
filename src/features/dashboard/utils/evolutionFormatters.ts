const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

import { formatNumber } from '../../../shared/utils/numberFormat';

export { formatNumber };

/** Volume: abaixo de 1 t em kg, acima em toneladas. */
export const formatTonnage = (kg: number): { value: string; unit: string } =>
  kg < 1000 ? { value: formatNumber(kg, 0), unit: 'kg' } : { value: formatNumber(kg / 1000, 1), unit: 't' };

export type DeltaTone = 'up' | 'down' | 'flat';

/** Variação contra o período anterior; null quando não há base de comparação. */
export const formatDelta = (current: number, previous: number | null): { text: string; tone: DeltaTone } | null => {
  if (previous === null) return null;
  if (previous === 0) return current === 0 ? { text: 'igual', tone: 'flat' } : null;
  const pct = Math.round(((current - previous) / previous) * 100);
  if (pct === 0) return { text: 'igual', tone: 'flat' };
  return { text: `${pct > 0 ? '+' : '−'}${Math.abs(pct)}%`, tone: pct > 0 ? 'up' : 'down' };
};

export const formatShortDate = (iso: string) => {
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
};
