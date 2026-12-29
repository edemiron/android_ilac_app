/**
 * primaryInkOnTint: `withAlpha(colors.primary, α)` zemin üstündeki birincil renkli yazı,
 * tüm paletlerde ve iki temada görünen zeminde AA (4,5:1) olur.
 */
import { darkColors, lightColors } from '../../contexts/ThemeContext';
import { ACCENT_LIST, derivePrimaryTokens } from '../../theme/palettes';
import { MIN_TEXT_CONTRAST, compositeOver, contrastRatio } from '../../theme/contrast';
import { TINT_INK_ALPHA, primaryInkOnTint, primaryTintInk } from '../../theme/primaryTint';
import { ALPHA } from '../../utils/colors';

const ratio = (a: string, b: string): number => contrastRatio(a, b) ?? 0;

const modes = [
  ['açık', false, lightColors],
  ['koyu', true, darkColors],
] as const;

// Kullanım yerleri: [alfa, alttaki yüzeyler]
const usages = [
  ['PeriodSelector (wash)', ALPHA.wash, (c: typeof lightColors) => [c.background, c.card]],
  ['WeeklyCalendarStrip (0,15)', 0.15, (c: typeof lightColors) => [c.background, c.card]],
  ['PermissionItemRow (fill)', ALPHA.fill, (c: typeof lightColors) => [c.card, c.background]],
  ['AvatarGroup (veil)', ALPHA.veil, (c: typeof lightColors) => [c.card]],
] as const;

describe('primaryInkOnTint', () => {
  it('Nane açık: ham #0C8379, (229,240,241) tonlu zeminde 3,98:1 idi', () => {
    // Eski zemin (#F8FAFC) üstündeki ölçüm; kuralın neden var olduğunu kaydeder.
    const tint = compositeOver('#0C8379', ALPHA.wash, '#F8FAFC');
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

// `colors.primary + '08'..'33'` (hex alfa) tonlu zeminler: AddMedicine, Caregiver, PinForm vb.
const TINT_ALPHAS = [0.03, 0.06, 0.08, 0.1, 0.12, 0.15, 0.2] as const;

describe('primaryTintInk (primary + hex-alfa tonlu zemin üstündeki yazı/ikon)', () => {
  it('taban alfa, kod tabanındaki en koyu ton olan 0x33 (%20) ile aynı', () => {
    expect(TINT_INK_ALPHA).toBeCloseTo(0x33 / 255, 5);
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
      const ink = primaryTintInk(colors);
      const surfaces = [
        ['background', colors.background],
        ['card', colors.card],
        ['surfaceContainer', colors.surfaceContainer],
        ['inputBackground', colors.inputBackground],
      ] as const;

      it.each(TINT_ALPHAS)('alfa %s: yazı tüm yüzeylerde >= 4,5:1', alpha => {
        for (const [, surface] of surfaces) {
          expect(ratio(ink, compositeOver(colors.primary, alpha, surface))).toBeGreaterThanOrEqual(
            MIN_TEXT_CONTRAST
          );
        }
      });

      it('rengi `primaryText`ten türetir: ton korunur, gereksiz koyulaştırma yok', () => {
        // Zaten yeterliyse aynen döner; değilse yalnız yeterince koyulaşır/açılır.
        const needsChange = surfaces.some(
          ([, surface]) =>
            ratio(colors.primaryText, compositeOver(colors.primary, TINT_INK_ALPHA, surface)) <
            MIN_TEXT_CONTRAST
        );
        if (!needsChange) expect(ink).toBe(colors.primaryText);
      });
    });
  });
});
