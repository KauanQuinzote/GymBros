import { computeNextStreak } from '../domain/computeNextStreak';

describe('computeNextStreak (issue #43)', () => {
  it('soma 1 quando o último treino foi ontem', () => {
    expect(computeNextStreak('2026-11-14', '2026-11-15', 10)).toBe(11);
  });

  it('não altera quando o treino de hoje já foi contado', () => {
    expect(computeNextStreak('2026-11-15', '2026-11-15', 10)).toBeNull();
  });

  it('volta para 1 quando o último treino foi antes de ontem', () => {
    expect(computeNextStreak('2026-11-01', '2026-11-15', 10)).toBe(1);
    expect(computeNextStreak('2026-11-13', '2026-11-15', 10)).toBe(1);
  });

  it('vai para 1 quando a data é de hoje mas o streak está zerado', () => {
    expect(computeNextStreak('2026-11-15', '2026-11-15', 0)).toBe(1);
  });

  it('começa em 1 quando não há treino anterior', () => {
    expect(computeNextStreak(undefined, '2026-11-15', 0)).toBe(1);
    expect(computeNextStreak(null, '2026-11-15', 5)).toBe(1);
  });

  it('considera ontem na virada de mês e de ano', () => {
    expect(computeNextStreak('2026-10-31', '2026-11-01', 3)).toBe(4);
    expect(computeNextStreak('2026-12-31', '2027-01-01', 3)).toBe(4);
    expect(computeNextStreak('2028-02-28', '2028-02-29', 3)).toBe(4);
  });

  it('volta para 1 com data inválida', () => {
    expect(computeNextStreak('lixo', '2026-11-15', 7)).toBe(1);
  });

  it('não zera quando a data salva parece futura (dado antigo em UTC, troca de fuso, viagem)', () => {
    // Código antigo gravava 22h de 01/11 em SP como '2026-11-02'
    expect(computeNextStreak('2026-11-02', '2026-11-01', 10)).toBeNull();
    expect(computeNextStreak('2026-11-20', '2026-11-15', 7)).toBeNull();
  });

  it('aceita data com horário (timestamp ISO) usando só a parte da data', () => {
    expect(computeNextStreak('2026-11-14T00:00:00+00:00', '2026-11-15', 4)).toBe(5);
    expect(computeNextStreak('2026-11-15T21:00:00.000Z', '2026-11-15', 4)).toBeNull();
  });
});
