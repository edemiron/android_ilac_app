/**
 * primaryInkOnTint: `withAlpha(colors.primary, α)` zemin üstündeki birincil renkli yazı,
 * tüm paletlerde ve iki temada görünen zeminde AA (4,5:1) olur.
 */
import { darkColors, lightColors } from '../../contexts/ThemeContext';
import { ACCENT_LIST, derivePrimaryTokens } from '../../theme/palettes';
import { MIN_TEXT_CONTRAST, compositeOver, contrastRatio } from '../../theme/contrast';
import { primaryInkOnTint } from '../../theme/primaryTint';
import { ALPHA } from '../../utils/colors';

const ratio = (a: string, b: string): number => contrastRatio(a, b) ?? 0;

const modes = [
  ['açık', false, lightColors],
  ['koyu', true, darkColors],
] as const;

// Kullanım yerleri: [alfa, alttaki yüzeyler]
const usages = [
  ['PeriodSelector (wash)', ALPHA.wash, (c: typeof lightColors) => [c.background, c.card]],
  [
    'WeeklyCalendarStrip / TimeSlotGrid (0,15)',
    0.15,
    (c: typeof lightColors) => [c.background, c.card],
  ],
  ['PermissionItemRow (fill)', ALPHA.fill, (c: typeof lightColors) => [c.card, c.background]],
  ['AvatarGroup (veil)', ALPHA.veil, (c: typeof lightColors) => [c.card]],
] as const;

describe('primaryInkOnTint', () => {
  it('Nane açık: ham #0C8379, (229,240,241) tonlu zeminde 3,98:1 idi', () => {
    const tint = compositeOver('#0C8379', ALPHA.wash, lightColors.background);
    expect(ratio('#0C8379', tint)).toBeLessThan(MIN_TEXT_CONTRAST);
    expect(ratio('#0C8379', tint)).toBeCloseTo(3.98, 1);
  });

  describe.each(modes)('%s tema', (_label, isDark, base) => {
    describe.each(ACCENT_LIST)('palet $id', palette => {
      const tokens = derivePrimaryTokens(
        palette,
        isDark,
        base.textOnPrimary,
        base.surfaceContainer
      );
      const colors = { ...base, ...tokens };

      it.each(usages)('%s: yazı tüm yüzeylerde >= 4,5:1', (_name, alpha, surfaces) => {
        const ink = primaryInkOnTint(colors, alpha, ...surfaces(colors));
        for (const surface of surfaces(colors)) {
          expect(ratio(ink, compositeOver(colors.primary, alpha, surface))).toBeGreaterThanOrEqual(
            MIN_TEXT_CONTRAST
          );
        }
      });
    });
  });

  it('zaten yeterliyse primaryText aynen döner', () => {
    const colors = { primary: '#38BDF8', primaryText: '#38BDF8' };
    expect(primaryInkOnTint(colors, ALPHA.wash, '#0F172A')).toBe('#38BDF8');
  });
});
