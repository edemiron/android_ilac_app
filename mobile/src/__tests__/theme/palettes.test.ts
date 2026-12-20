import { contrastRatio, hexToHsl } from '../../theme/contrast';
import {
  ACCENT_LIST,
  ACCENT_PALETTES,
  DEFAULT_ACCENT,
  derivePrimaryTokens,
} from '../../theme/palettes';

// Tema tabanındaki tercih edilen yazı renkleri (ThemeContext lightColors/darkColors)
const PREFERRED_LIGHT = '#FFFFFF';
const PREFERRED_DARK = '#0F172A';
const NEAR_WHITE = '#F8FAFC';
// ThemeProvider'ın metin türevi için kullandığı en kötü yaygın zeminler (surfaceContainer)
const TEXT_BG_LIGHT = '#F1F5F9';
const TEXT_BG_DARK = '#1E293B';

// AA öncesi değerler: marka tonunun korunduğunu doğrulamak için
const ORIGINAL_LIGHT: Record<string, string> = {
  ocean: '#0EA5E9',
  sunset: '#F97316',
  forest: '#059669',
  lavender: '#8B5CF6',
  cherry: '#E11D48',
  mint: '#0D9488',
};
const ORIGINAL_DARK: Record<string, string> = {
  ocean: '#38BDF8',
  sunset: '#FB923C',
  forest: '#34D399',
  lavender: '#A78BFA',
  cherry: '#FB7185',
  mint: '#14B8A6',
};

const ratio = (a: string, b: string): number => contrastRatio(a, b) as number;
const lightness = (hex: string): number => hexToHsl(hex)!.l;

describe('vurgu paletleri: geriye uyum', () => {
  it('palet kimlikleri, varsayılan ve önizleme değişmez', () => {
    expect(Object.keys(ACCENT_PALETTES)).toEqual([
      'ocean',
      'sunset',
      'forest',
      'lavender',
      'cherry',
      'mint',
    ]);
    for (const [key, p] of Object.entries(ACCENT_PALETTES)) {
      expect(p.id).toBe(key);
      expect(p.preview).toBe(p.lightPrimary);
    }
    expect(DEFAULT_ACCENT).toBe('mint');
    expect(ACCENT_LIST).toHaveLength(6);
  });

  it.each(ACCENT_LIST)('palet $id: marka tonu korunur, açıklık yalnız azalır', p => {
    const before = hexToHsl(ORIGINAL_LIGHT[p.id])!;
    const after = hexToHsl(p.lightPrimary)!;
    expect(Math.abs(after.h - before.h)).toBeLessThanOrEqual(1);
    expect(after.l).toBeLessThanOrEqual(before.l);
    expect(p.darkPrimary).toBe(ORIGINAL_DARK[p.id]);
  });
});

describe.each(ACCENT_LIST)('palet $id', p => {
  describe.each([
    ['açık', false, PREFERRED_LIGHT, TEXT_BG_LIGHT],
    ['koyu', true, PREFERRED_DARK, TEXT_BG_DARK],
  ])('%s tema', (_name, isDark, preferred, textBg) => {
    const t = derivePrimaryTokens(p, isDark, preferred, textBg);

    it('birincil düğme yazısı en az 4,5:1 ve marka yazı rengi korunur', () => {
      expect(ratio(t.textOnPrimary, t.primary)).toBeGreaterThanOrEqual(4.5);
      expect(t.textOnPrimary).toBe(preferred);
    });

    it('metin amaçlı birincil (primaryText) zeminlerde en az 4,5:1; tonu korur', () => {
      expect(ratio(t.primaryText, textBg)).toBeGreaterThanOrEqual(4.5);
      // sayfa zemini ve kart yüzeyi de geçmeli
      expect(ratio(t.primaryText, isDark ? '#0F172A' : NEAR_WHITE)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(t.primaryText, isDark ? '#1E293B' : '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
      const before = hexToHsl(t.primary)!;
      const after = hexToHsl(t.primaryText)!;
      expect(Math.abs(after.h - before.h)).toBeLessThanOrEqual(2);
      // dolgu rengi değişmez; yalnız açık temada koyulaşabilir
      expect(lightness(t.primaryText)).toBeLessThanOrEqual(lightness(t.primary) + (isDark ? 1 : 0));
    });

    it('gradyanın iki ucunda beyaz yazı en az 4,5:1', () => {
      // textOnGradient iki temada da beyaz
      expect(ratio('#FFFFFF', t.gradientStart)).toBeGreaterThanOrEqual(4.5);
      expect(ratio('#FFFFFF', t.gradientEnd)).toBeGreaterThanOrEqual(4.5);
    });

    it('primary, primaryDark ve primaryLight birbirinden farklıdır', () => {
      expect(new Set([t.primary, t.primaryDark, t.primaryLight]).size).toBe(3);
    });

    it('türevler doğru yönde ve okunur', () => {
      if (isDark) {
        expect(lightness(t.primaryDark)).toBeGreaterThan(lightness(t.primary));
        expect(ratio(PREFERRED_DARK, t.primaryDark)).toBeGreaterThanOrEqual(4.5);
        expect(ratio(NEAR_WHITE, t.primaryLight)).toBeGreaterThanOrEqual(4.5);
      } else {
        expect(lightness(t.primaryDark)).toBeLessThan(lightness(t.primary));
        expect(ratio('#FFFFFF', t.primaryDark)).toBeGreaterThanOrEqual(4.5);
        expect(lightness(t.primaryLight)).toBeGreaterThanOrEqual(0.9);
        expect(ratio(PREFERRED_DARK, t.primaryLight)).toBeGreaterThanOrEqual(4.5);
      }
    });

    it('primaryFixed açık AA primary olarak kalır', () => {
      expect(t.primaryFixed).toBe(p.lightPrimary);
    });
  });
});

describe('derivePrimaryTokens: yedek davranış', () => {
  it('tercih edilen yazı AA vermiyorsa okunur renge düşer', () => {
    // Beyaz bu koyu temada (açık primary üstünde) yetmez: yedek koyu lacivert olmalı
    const t = derivePrimaryTokens(ACCENT_PALETTES.mint, true, '#FFFFFF', TEXT_BG_DARK);
    expect(t.textOnPrimary).toBe('#0F172A');
  });
});

describe('koyu tema: birincil dolgu üstü yazı (6 palet x koyu tema)', () => {
  it.each(ACCENT_LIST)('palet $id: onPrimary/primary en az 4,5:1', p => {
    const t = derivePrimaryTokens(p, true, PREFERRED_DARK, TEXT_BG_DARK);
    expect(ratio(t.textOnPrimary, t.primary)).toBeGreaterThanOrEqual(4.5);
    // beyaz bu dolgularda yetmiyor: regresyon bekçisi (düzeltme beyaz yerine bu token'ı kullanır)
    expect(ratio('#FFFFFF', t.primary)).toBeLessThan(4.5);
  });
});
