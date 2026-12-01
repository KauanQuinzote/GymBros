import { formatDelta, formatNumber, formatTonnage } from '../utils/evolutionFormatters';

describe('evolutionFormatters', () => {
  it('formats numbers in pt-BR', () => {
    expect(formatNumber(82.5)).toBe('82,5');
    expect(formatNumber(1240)).toBe('1.240');
  });

  it('shows volume in kg below one ton and in tons above', () => {
    expect(formatTonnage(850)).toEqual({ value: '850', unit: 'kg' });
    expect(formatTonnage(8420)).toEqual({ value: '8,4', unit: 't' });
  });

  it('compares against the previous period', () => {
    expect(formatDelta(112, 100)).toEqual({ text: '+12%', tone: 'up' });
    expect(formatDelta(92, 100)).toEqual({ text: '−8%', tone: 'down' });
    expect(formatDelta(100, 100)).toEqual({ text: 'igual', tone: 'flat' });
    expect(formatDelta(5, 0)).toBeNull();
    expect(formatDelta(5, null)).toBeNull();
  });
});
