/** Ana ekran "Atla" düğmesi: görünen zeminde AA (4,5:1); tema `error` token'ı değişmez. */
import { MIN_TEXT_CONTRAST, contrastRatio } from '../../theme/contrast';
import { DOSE_CARD_SURFACE, getSkipButtonColors } from '../../theme/skipButton';

const ratio = (a: string, b: string): number => contrastRatio(a, b) ?? 0;

describe('getSkipButtonColors', () => {
  it('eski koyu tema değeri (#EF4444, görünen zemin ≈ #332C3C) 3,56:1 idi', () => {
    expect(ratio('#EF4444', '#332C3C')).toBeLessThan(MIN_TEXT_CONTRAST);
    expect(ratio('#EF4444', '#332C3C')).toBeCloseTo(3.56, 1);
  });

  it.each([
    ['koyu', true],
    ['açık', false],
  ])('%s temada yazı görünen zeminde >= 4,5:1', (_label, isDark) => {
    const { ink, surface } = getSkipButtonColors(isDark);
    expect(ratio(ink, surface)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
  });

  it('koyu temada zemin kart + kırmızı tondur; yazı kırmızı tonda kalır (ton korunur)', () => {
    const { ink, surface } = getSkipButtonColors(true);
    expect(surface).toBe('#332C3C');
    expect(ink).not.toBe('#EF4444');
    const [r, g, b] = [1, 3, 5].map(i => parseInt(ink.slice(i, i + 2), 16));
    expect(r).toBeGreaterThan(g);
    expect(r).toBeGreaterThan(b);
  });

  it('açık temada eski #DC2626 görünen zeminde (#FEF2F2) 4,41:1 idi; türev kırmızı kalır', () => {
    expect(ratio('#DC2626', '#FEF2F2')).toBeLessThan(MIN_TEXT_CONTRAST);
    const { ink } = getSkipButtonColors(false);
    const [r, g, b] = [1, 3, 5].map(i => parseInt(ink.slice(i, i + 2), 16));
    expect(r).toBeGreaterThan(g);
    expect(r).toBeGreaterThan(b);
  });

  it('doz kartı zemini sabitleri', () => {
    expect(DOSE_CARD_SURFACE).toEqual({ dark: '#1E293B', light: '#FFFFFF' });
  });
});
