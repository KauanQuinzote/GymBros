import { resolveFontFamily } from '../typography';

describe('resolveFontFamily', () => {
  it('maps Tailwind weight classes to the matching Inter file', () => {
    expect(resolveFontFamily('text-sm font-bold')).toBe('Inter_700Bold');
    expect(resolveFontFamily('font-extrabold text-2xl')).toBe('Inter_700Bold');
    expect(resolveFontFamily('font-semibold')).toBe('Inter_600SemiBold');
    expect(resolveFontFamily('font-medium')).toBe('Inter_500Medium');
    expect(resolveFontFamily('font-normal')).toBe('Inter_400Regular');
  });

  it('defaults body text to Inter Medium', () => {
    expect(resolveFontFamily('text-slate-400 text-xs')).toBe('Inter_500Medium');
    expect(resolveFontFamily(undefined)).toBe('Inter_500Medium');
  });

  it('uses Barlow Semi Condensed for font-num, SemiBold by default', () => {
    expect(resolveFontFamily('font-num text-2xl')).toBe('BarlowSemiCondensed_600SemiBold');
    expect(resolveFontFamily('font-num font-bold')).toBe('BarlowSemiCondensed_700Bold');
    expect(resolveFontFamily('font-num font-medium')).toBe('BarlowSemiCondensed_500Medium');
  });

  it('falls back to an inline fontWeight when there is no weight class', () => {
    expect(resolveFontFamily('text-sm', '700')).toBe('Inter_700Bold');
    expect(resolveFontFamily('text-sm', 600)).toBe('Inter_600SemiBold');
    expect(resolveFontFamily('font-medium', '700')).toBe('Inter_500Medium');
  });

  it('does not confuse similar class names', () => {
    expect(resolveFontFamily('font-numeric-x')).toBe('Inter_500Medium');
    expect(resolveFontFamily('hover:font-boldish')).toBe('Inter_500Medium');
  });
});
