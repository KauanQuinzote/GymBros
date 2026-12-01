import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { BarlowSemiCondensed_500Medium } from '@expo-google-fonts/barlow-semi-condensed/500Medium';
import { BarlowSemiCondensed_600SemiBold } from '@expo-google-fonts/barlow-semi-condensed/600SemiBold';
import { BarlowSemiCondensed_700Bold } from '@expo-google-fonts/barlow-semi-condensed/700Bold';

/**
 * Tipografia v2 (docs/DESIGN.md):
 * - Inter para texto e interface.
 * - Barlow Semi Condensed para números medidos (kg, reps, tempo, pontos), via classe `font-num`.
 * No React Native cada peso é um arquivo/família própria; `resolveFontFamily` escolhe o arquivo
 * a partir das classes de peso do Tailwind (`font-medium`, `font-semibold`, `font-bold`...).
 */
export const FONT_ASSETS = {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  BarlowSemiCondensed_500Medium,
  BarlowSemiCondensed_600SemiBold,
  BarlowSemiCondensed_700Bold,
};

type Weight = 400 | 500 | 600 | 700;

const INTER: Record<Weight, string> = {
  400: 'Inter_400Regular',
  500: 'Inter_500Medium',
  600: 'Inter_600SemiBold',
  700: 'Inter_700Bold',
};

const NUM: Record<Weight, string> = {
  400: 'BarlowSemiCondensed_500Medium',
  500: 'BarlowSemiCondensed_500Medium',
  600: 'BarlowSemiCondensed_600SemiBold',
  700: 'BarlowSemiCondensed_700Bold',
};

const WEIGHT_CLASSES: [RegExp, Weight][] = [
  [/(^|\s)font-(black|extrabold|bold)(\s|$)/, 700],
  [/(^|\s)font-semibold(\s|$)/, 600],
  [/(^|\s)font-medium(\s|$)/, 500],
  [/(^|\s)font-(normal|light|thin|extralight)(\s|$)/, 400],
];

const fromStyleWeight = (weight: unknown): Weight | null => {
  if (weight === undefined || weight === null) return null;
  if (weight === 'bold') return 700;
  if (weight === 'normal') return 400;
  const n = Number(weight);
  if (!Number.isFinite(n)) return null;
  if (n >= 700) return 700;
  if (n >= 600) return 600;
  if (n >= 500) return 500;
  return 400;
};

export const isNumericClass = (className?: string) => /(^|\s)font-num(\s|$)/.test(className ?? '');

/** Família da fonte para um texto, a partir das classes e do fontWeight inline. */
export function resolveFontFamily(className?: string, styleWeight?: unknown): string {
  const numeric = isNumericClass(className);
  const fromClass = WEIGHT_CLASSES.find(([re]) => re.test(className ?? ''))?.[1] ?? null;
  const weight = fromClass ?? fromStyleWeight(styleWeight) ?? (numeric ? 600 : 500);
  return numeric ? NUM[weight] : INTER[weight];
}
