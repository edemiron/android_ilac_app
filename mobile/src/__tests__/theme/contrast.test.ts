import {
  MIN_TEXT_CONTRAST,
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
