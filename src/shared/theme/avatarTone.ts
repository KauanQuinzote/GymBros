/**
 * Padrão de avatar v2: fundo escuro e letra clara da mesma família da cor escolhida pelo bro,
 * no lugar da cor saturada com texto branco. Mistura a cor com preto (fundo) e com branco (texto).
 */
const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));

const parseHex = (hex: string): [number, number, number] | null => {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const h = m[1].length === 3 ? m[1].split('').map((c) => c + c).join('') : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
};

const toHex = (rgb: number[]) => `#${rgb.map((c) => clamp(c).toString(16).padStart(2, '0')).join('')}`.toUpperCase();

export function avatarTone(hex?: string | null): { background: string; foreground: string } {
  const rgb = parseHex(hex || '') ?? parseHex('#0A84FF')!;
  return {
    background: toHex(rgb.map((c) => c * 0.38)),
    foreground: toHex(rgb.map((c) => c + (255 - c) * 0.72)),
  };
}
