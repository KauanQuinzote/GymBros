import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { toLocalDateString } from '../utils/localDate';

const CHECK_MS = 60 * 1000;

/** Dia local atual (`YYYY-MM-DD`); atualiza na virada do dia e ao voltar para o app. */
export const useToday = (): string => {
  const [today, setToday] = useState(() => toLocalDateString());
  useEffect(() => {
    const check = () => setToday(toLocalDateString());
    const timer = setInterval(check, CHECK_MS);
    const subscription = AppState.addEventListener('change', check);
    return () => {
      clearInterval(timer);
      subscription?.remove();
    };
  }, []);
  return today;
};
