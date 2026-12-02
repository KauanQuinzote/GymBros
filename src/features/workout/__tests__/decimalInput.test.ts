import { formatDecimalInput, parseDecimalInput, stepWeightKg, stepperFontSize } from '../utils/workoutFormatters';

describe('campos numéricos de carga', () => {
  it('aceita vírgula ou ponto como separador decimal', () => {
    expect(parseDecimalInput('82,5')).toBe(82.5);
    expect(parseDecimalInput('82.5')).toBe(82.5);
    expect(parseDecimalInput(' 101,25 ')).toBe(101.25);
    expect(parseDecimalInput('')).toBeNaN();
    expect(parseDecimalInput('abc')).toBeNaN();
  });

  it('exibe a carga com vírgula e até 2 casas', () => {
    expect(formatDecimalInput(82.5)).toBe('82,5');
    expect(formatDecimalInput(100)).toBe('100');
    expect(formatDecimalInput(101.256)).toBe('101,26');
  });

  it('os botões − e + entendem vírgula e devolvem com vírgula', () => {
    expect(stepWeightKg('82,5', 2.5)).toBe('85');
    expect(stepWeightKg('80', 2.5)).toBe('82,5');
  });

  it('diminui a fonte conforme o número cresce, para caber entre os botões', () => {
    expect(stepperFontSize('80')).toBe(28);
    expect(stepperFontSize('100')).toBe(28);
    expect(stepperFontSize('82,5')).toBe(22);
    expect(stepperFontSize('102,5')).toBe(18);
    expect(stepperFontSize('101,25')).toBe(15);
    expect(stepperFontSize('1000,25')).toBe(15);
  });
});
