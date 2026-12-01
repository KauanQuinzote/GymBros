const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

import { formatNumber, formatDelta, DeltaTone } from '../../../shared/utils/numberFormat';

export { formatNumber, formatDelta };
export type { DeltaTone };

/** Volume: abaixo de 1 t em kg, acima em toneladas. */
export const formatTonnage = (kg: number): { value: string; unit: string } =>
  kg < 1000 ? { value: formatNumber(kg, 0), unit: 'kg' } : { value: formatNumber(kg / 1000, 1), unit: 't' };

export const formatShortDate = (iso: string) => {
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
};
