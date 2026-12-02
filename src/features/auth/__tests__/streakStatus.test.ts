import { streakStatus } from '../domain/streakStatus';

describe('streakStatus', () => {
  it.each([
    ['treinou hoje', '2026-12-02', { days: 5, trainedToday: true }],
    ['treinou ontem: ainda dá para manter', '2026-12-01', { days: 5, trainedToday: false }],
    ['anteontem: quebrou', '2026-11-30', { days: 0, trainedToday: false }],
    ['data futura (fuso)', '2026-12-03', { days: 5, trainedToday: true }],
    ['sem data', undefined, { days: 0, trainedToday: false }],
    ['data inválida', 'lixo', { days: 0, trainedToday: false }],
  ])('%s', (_name, last, expected) => {
    expect(streakStatus(5, last, '2026-12-02')).toEqual(expected);
  });
});
