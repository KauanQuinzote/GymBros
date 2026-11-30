const DAY_MS = 24 * 60 * 60 * 1000;

/** Dias de calendario entre duas datas `YYYY-MM-DD` (b - a). NaN se alguma for invalida. */
const daysBetween = (a: string, b: string): number => {
  const parse = (s: string) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    return m ? Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : NaN;
  };
  return Math.round((parse(b) - parse(a)) / DAY_MS);
};

/**
 * Proximo valor do streak (dias seguidos de treino) ao finalizar um treino em `today` (data local).
 * - ultimo treino hoje: `null` (ja contado, nada muda)
 * - ultimo treino ontem: `streak + 1`
 * - qualquer outro caso (lacuna, sem data, data invalida/futura): recomeca em 1
 */
export const computeNextStreak = (
  lastWorkoutDate: string | null | undefined,
  today: string,
  streak: number
): number | null => {
  if (!lastWorkoutDate) return 1;
  const gap = daysBetween(lastWorkoutDate, today);
  if (gap === 0) return null;
  if (gap === 1) return streak + 1;
  return 1;
};
