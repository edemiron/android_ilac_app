import { contrastRatio, readableOn, relativeLuminance } from '../../theme/contrast';
import { ACCENT_PALETTES } from '../../theme/palettes';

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

  it.each(Object.values(ACCENT_PALETTES))(
    'palet $id: açık ve koyu primary üstündeki yazı en az 3:1',
    p => {
      for (const bg of [p.lightPrimary, p.darkPrimary]) {
        const fg = readableOn(bg, '#FFFFFF');
        expect(contrastRatio(fg, bg) as number).toBeGreaterThanOrEqual(3);
      }
    }
  );
});
