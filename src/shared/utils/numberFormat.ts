/** Número em pt-BR com até `digits` casas decimais (82,5 · 1.240). Sem Intl, que varia entre engines JS. */
export const formatNumber = (value: number, digits = 1) => {
  const factor = 10 ** digits;
  const rounded = Math.round(value * factor) / factor;
  const [int, dec] = Math.abs(rounded).toFixed(digits).split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const decimals = dec ? dec.replace(/0+$/, '') : '';
  return `${rounded < 0 ? '−' : ''}${grouped}${decimals ? `,${decimals}` : ''}`;
};

/** Carga em kg com vírgula decimal e até 2 casas (82,5 · 101,25). */
export const formatWeight = (kg: number) => formatNumber(kg, 2);

export type DeltaTone = 'up' | 'down' | 'flat';

/** Variação contra o período anterior; null quando não há base de comparação. */
export const formatDelta = (current: number, previous: number | null): { text: string; tone: DeltaTone } | null => {
  if (previous === null) return null;
  if (previous === 0) return current === 0 ? { text: 'igual', tone: 'flat' } : null;
  const pct = Math.round(((current - previous) / previous) * 100);
  if (pct === 0) return { text: 'igual', tone: 'flat' };
  return { text: `${pct > 0 ? '+' : '−'}${Math.abs(pct)}%`, tone: pct > 0 ? 'up' : 'down' };
};
