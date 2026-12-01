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
