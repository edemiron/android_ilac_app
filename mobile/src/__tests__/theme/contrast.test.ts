import { darkColors, lightColors, type ThemeColors } from '../../contexts/ThemeContext';
import {
  MIN_TEXT_CONTRAST,
  compositeOver,
  contrastRatio,
  ensureContrast,
  hexToHsl,
  hslToHex,
  pickOnColor,
  readableOn,
  relativeLuminance,
  shiftLightness,
  withLightness,
} from '../../theme/contrast';

describe('contrast yardımcıları', () => {
  it('bilinen çiftlerde WCAG oranlarını verir', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 0);
    // Cihaz incelemesinde ölçülen değerler (2026-12-19)
    expect(contrastRatio('#FFFFFF', '#14B8A6')).toBeCloseTo(2.49, 1);
    expect(contrastRatio('#FFFFFF', '#F59E0B')).toBeCloseTo(2.15, 1);
  });

  it('kısa hex ve çözülemeyen değeri güvenle işler', () => {
    expect(relativeLuminance('#FFF')).toBeCloseTo(1, 5);
    expect(relativeLuminance('not-a-color')).toBeNull();
    expect(contrastRatio('#FFFFFF', 'rgba(0,0,0,0.5)')).toBeNull();
    // Çözülemeyen arka planda tercih edilen renk AYNEN döner
    expect(readableOn('rgba(0,0,0,0.5)', '#FFFFFF')).toBe('#FFFFFF');
  });

  it('tercih edilen renk yeterliyse DEĞİŞTİRMEZ (marka görünümü korunur)', () => {
    expect(readableOn('#0D9488', '#FFFFFF')).toBe('#FFFFFF'); // 3,74:1 >= 3
    expect(readableOn('#0F766E', '#FFFFFF')).toBe('#FFFFFF');
  });

  it('beyaz yetmiyorsa koyu laciverte geçer', () => {
    expect(readableOn('#14B8A6', '#FFFFFF')).toBe('#0F172A'); // 2,49:1
    expect(readableOn('#F59E0B', '#FFFFFF')).toBe('#0F172A'); // 2,15:1
  });

  it('koyu tercih açık zeminde yetmezse beyaza geçer', () => {
    expect(readableOn('#1E293B', '#0F172A')).toBe('#FFFFFF');
  });

  it('4,5 eşiğiyle 3,74:1 zeminde beyaz yetmez, koyu lacivert seçilir', () => {
    expect(MIN_TEXT_CONTRAST).toBe(4.5);
    expect(readableOn('#0D9488', '#FFFFFF', MIN_TEXT_CONTRAST)).toBe('#0F172A');
    // AA'yı geçen yeni mint primary'de beyaz korunur
    expect(readableOn('#0C8379', '#FFFFFF', MIN_TEXT_CONTRAST)).toBe('#FFFFFF');
  });
});

describe('HSL yardımcıları', () => {
  it('hexToHsl bilinen değerleri verir ve çözülemeyeni null döndürür', () => {
    const hsl = hexToHsl('#0D9488');
    expect(hsl).not.toBeNull();
    expect(hsl!.h).toBeCloseTo(174.7, 0);
    expect(hsl!.s).toBeCloseTo(0.839, 2);
    expect(hsl!.l).toBeCloseTo(0.316, 2);
    expect(hexToHsl('#FFF')).toEqual({ h: 0, s: 0, l: 1 });
    expect(hexToHsl('xyz')).toBeNull();
  });

  it.each([
    '#0EA5E9',
    '#F97316',
    '#059669',
    '#8B5CF6',
    '#E11D48',
    '#0D9488',
    '#0B7CB0',
    '#C35305',
    '#04855D',
    '#8553F5',
    '#0C8379',
  ])('%s HSL gidiş-dönüşte aynı kalır', hex => {
    const { h, s, l } = hexToHsl(hex)!;
    expect(hslToHex(h, s, l)).toBe(hex);
  });

  it('withLightness tonu korur', () => {
    const before = hexToHsl('#0EA5E9')!;
    const after = hexToHsl(withLightness('#0EA5E9', 0.37))!;
    expect(Math.abs(after.h - before.h)).toBeLessThanOrEqual(0.5);
    expect(after.l).toBeCloseTo(0.37, 1);
  });

  it('shiftLightness sınırlarda kırpar, çözülemeyen girdiyi aynen döndürür', () => {
    expect(shiftLightness('#0EA5E9', 1)).toBe('#FFFFFF');
    expect(shiftLightness('#0EA5E9', -1)).toBe('#000000');
    expect(shiftLightness('not-a-color', 0.1)).toBe('not-a-color');
    expect(withLightness('not-a-color', 0.5)).toBe('not-a-color');
  });
});

describe('pickOnColor', () => {
  it('parlak koyu-tema vurgularında koyu lacivert seçer (>= 4,5:1)', () => {
    for (const bg of ['#14B8A6', '#38BDF8', '#FB923C', '#34D399', '#A78BFA', '#FB7185']) {
      const on = pickOnColor(bg);
      expect(on).toBe('#0F172A');
      expect(contrastRatio(on, bg)!).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    }
  });

  it('koyu dolguda beyaz seçer; çözülemeyen renkte beyaza düşer', () => {
    expect(pickOnColor('#047857')).toBe('#FFFFFF');
    expect(pickOnColor('#0F172A')).toBe('#FFFFFF');
    expect(pickOnColor('nope')).toBe('#FFFFFF');
  });
});

describe('ensureContrast', () => {
  it('yeterli rengi aynen korur', () => {
    expect(ensureContrast('#0F172A', '#FFFFFF')).toBe('#0F172A');
  });

  it('açık zeminde koyulaştırır, tonu korur ve eşiği geçer', () => {
    const out = ensureContrast('#0C8379', '#F1F5F9');
    expect(contrastRatio(out, '#F1F5F9')!).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    expect(Math.abs(hexToHsl(out)!.h - hexToHsl('#0C8379')!.h)).toBeLessThanOrEqual(2);
    expect(hexToHsl(out)!.l).toBeLessThan(hexToHsl('#0C8379')!.l);
  });

  it('koyu zeminde açar', () => {
    const out = ensureContrast('#64748B', '#1E293B');
    expect(contrastRatio(out, '#1E293B')!).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    expect(hexToHsl(out)!.l).toBeGreaterThan(hexToHsl('#64748B')!.l);
  });

  it('çözülemeyen girdiyi değiştirmez', () => {
    expect(ensureContrast('nope', '#FFFFFF')).toBe('nope');
  });
});

/**
 * Tema token kontrast tablosu: tüm temalar x metin token'ı x yüzey >= 4,5:1.
 * Yarı saydam durum kaplamaları (hap/çip zemini) compositeOver ile gerçek renge çevrilir.
 */
type ColorKey = keyof ThemeColors;

const THEMES: ReadonlyArray<readonly [string, ThemeColors]> = [
  ['açık', lightColors],
  ['koyu', darkColors],
];

/** Metin taşıyan yüzeyler (Highest kademesi yalnız çerçeve/dolgu olarak kullanılır). */
const TEXT_SURFACES: ColorKey[] = [
  'background',
  'surface',
  'card',
  'surfaceContainerLowest',
  'surfaceContainerLow',
  'surfaceContainer',
  'surfaceContainerHigh',
  'cardElevated',
  'inputBackground',
];

/** Her metin yüzeyinde okunması gereken metin token'ları. */
const TEXT_TOKENS: ColorKey[] = [
  'text',
  'textSecondary',
  'textMuted',
  'onSurface',
  'onSurfaceVariant',
  'onSurfaceMuted',
  'error',
  'successText',
  'warningText',
  'placeholder',
  'tabInactive',
];

/** Gövde/kart yüzeyleri: yarı saydam durum kaplamalarının altındaki zemin. */
const OVERLAY_BASES: ColorKey[] = ['background', 'surface', 'surfaceContainer'];
/**
 * Koddaki gerçek kaplama opaklıkları (hex alfa '20' = 0,125; '30' = 0,19). Error kırmızısı
 * kendi kaplamasında daha koyu bir zemin yarattığından en fazla 0,15'e kadar doğrulanır.
 */
const OVERLAY_ALPHAS: Record<'success' | 'warning' | 'error', number[]> = {
  success: [0.125, 0.19],
  warning: [0.125, 0.19],
  error: [0.125, 0.15],
};

const cr = (a: string, b: string): number => contrastRatio(a, b) as number;

describe.each(THEMES)('%s tema token kontrast tablosu', (_name, c) => {
  const cases = TEXT_TOKENS.flatMap(token =>
    TEXT_SURFACES.map(surface => [token, surface] as const)
  );

  it.each(cases)('%s, %s üzerinde en az 4,5:1', (token, surface) => {
    expect(cr(c[token] as string, c[surface] as string)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
  });

  it.each([
    ['success', 'successText'],
    ['warning', 'warningText'],
    ['error', 'error'],
  ] as const)('%s tonunun metni (%s) yarı saydam kaplamada en az 4,5:1', (fill, textKey) => {
    for (const base of OVERLAY_BASES) {
      for (const alpha of OVERLAY_ALPHAS[fill]) {
        const tinted = compositeOver(c[fill], alpha, c[base] as string);
        expect(cr(c[textKey], tinted)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
      }
    }
  });

  it.each([
    ['onWarningContainer', 'warningContainer'],
    ['onSuccessContainer', 'successContainer'],
    ['onErrorContainer', 'errorContainer'],
    ['onPrimaryContainer', 'primaryContainer'],
    ['onTertiaryContainer', 'tertiaryContainer'],
  ] as const)('%s, %s üzerinde en az 4,5:1', (on, container) => {
    expect(cr(c[on], c[container])).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
  });

  it('metin hiyerarşisi korunur: text > textSecondary > textMuted (zemin kontrastı)', () => {
    const bg = c.background;
    expect(cr(c.text, bg)).toBeGreaterThan(cr(c.textSecondary, bg));
    expect(cr(c.textSecondary, bg)).toBeGreaterThan(cr(c.textMuted, bg));
  });

  it('durum dolgu renkleri (success/warning) değişmez; metin türevi aynı tonda kalır', () => {
    const hue = (hex: string): number => hexToHsl(hex)!.h;
    expect(Math.abs(hue(c.successText) - hue(c.success))).toBeLessThanOrEqual(5);
    expect(Math.abs(hue(c.warningText) - hue(c.warning))).toBeLessThanOrEqual(5);
  });
});

describe('durum dolguları ve dolgu üstü yazı', () => {
  it('açık tema: error dolgusu üstünde beyaz yazı en az 4,5:1', () => {
    expect(cr('#FFFFFF', lightColors.error)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
  });

  it('koyu tema: error dolgusu üstünde koyu yazı en az 4,5:1', () => {
    expect(cr(darkColors.textOnPrimary, darkColors.error)).toBeGreaterThanOrEqual(
      MIN_TEXT_CONTRAST
    );
  });

  it('success/warning dolgu rengi korunur (yalnız metin türevi eklendi)', () => {
    expect(lightColors.success).toBe('#10B981');
    expect(lightColors.warning).toBe('#F59E0B');
    expect(darkColors.success).toBe('#34D399');
    expect(darkColors.warning).toBe('#FBBF24');
  });

  it('açık temada error kırmızı ailesinde kalır (ton ±5°)', () => {
    expect(Math.abs(hexToHsl(lightColors.error)!.h - hexToHsl('#EF4444')!.h)).toBeLessThanOrEqual(
      5
    );
    expect(Math.abs(hexToHsl(darkColors.error)!.h - hexToHsl('#F87171')!.h)).toBeLessThanOrEqual(5);
  });
});
