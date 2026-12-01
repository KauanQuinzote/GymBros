const pad2 = (n: number): string => String(n).padStart(2, '0');

/**
 * Data no formato `YYYY-MM-DD` no fuso LOCAL do aparelho.
 * Use no lugar de `toISOString().split('T')[0]`, que usa UTC e vira o dia às 21h no Brasil (issue #41).
 */
export const toLocalDateString = (date: Date = new Date()): string =>
  `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
