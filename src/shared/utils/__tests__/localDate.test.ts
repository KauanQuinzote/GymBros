// Fuso fixo do Brasil: o "dia" em UTC vira às 21h no horário local
const originalTZ = process.env.TZ;
process.env.TZ = 'America/Sao_Paulo';

import { toLocalDateString } from '../localDate';

describe('toLocalDateString', () => {
  // process.env é compartilhado pelo worker do Jest: não vazar o fuso para outros arquivos
  afterAll(() => {
    process.env.TZ = originalTZ;
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('usa a data local depois das 21h (quando o UTC já virou o dia)', () => {
    // 22:30 de 01/11 em São Paulo = 01:30 de 02/11 em UTC
    expect(toLocalDateString(new Date('2026-11-02T01:30:00Z'))).toBe('2026-11-01');
  });

  it('usa a data local pela manhã', () => {
    // 08:00 de 02/11 em São Paulo
    expect(toLocalDateString(new Date('2026-11-02T11:00:00Z'))).toBe('2026-11-02');
  });

  it('preenche mês e dia com zero à esquerda', () => {
    expect(toLocalDateString(new Date('2026-01-05T15:00:00Z'))).toBe('2026-01-05');
  });

  it('trata a virada de ano no horário local', () => {
    // 23:00 de 31/12 em São Paulo = 02:00 de 01/01 em UTC
    expect(toLocalDateString(new Date('2027-01-01T02:00:00Z'))).toBe('2026-12-31');
  });

  it('usa o horário atual quando nenhuma data é passada', () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-11-02T01:30:00Z'));
    expect(toLocalDateString()).toBe('2026-11-01');
  });
});
