/**
 * Alarm ekranı mürekkep renkleri: tüm ilaç renkleri × metin rolleri AA (4,5:1).
 *
 * Alarm zemini ilacın rengidir; MEDICINE_COLORS hepsi açık ton olduğundan eski
 * düz beyaz yazı 1,4–2,8:1 kalıyordu (kırmızıda 2,51:1).
 */
import { MEDICINE_COLORS } from '../../constants';
import { MIN_TEXT_CONTRAST, compositeOver, contrastRatio } from '../../theme/contrast';
import {
  ALARM_CHIP_VEIL_ALPHA,
  ALARM_ICON_DISC_ALPHA,
  getAlarmInk,
} from '../../theme/alarmInk';
import { ALARM_ACTION_SURFACE, ALARM_ACTION_TEXT } from '../../theme/a11y';

const ratio = (a: string, b: string): number => contrastRatio(a, b) ?? 0;

describe('compositeOver', () => {
  it('opaklık 0 zemini, 1 ön planı verir', () => {
    expect(compositeOver('#FFFFFF', 0, '#FF6B6B')).toBe('#FF6B6B');
    expect(compositeOver('#000000', 1, '#FF6B6B')).toBe('#000000');
  });

  it('karışımı hesaplar (kart #1E293B + %10 #EF4444 ≈ #332C3C)', () => {
    expect(compositeOver('#EF4444', 0.1, '#1E293B')).toBe('#332C3C');
  });

  it('çözülemeyen renkte zemini döndürür', () => {
    expect(compositeOver('xyz', 0.5, '#123456')).toBe('#123456');
  });
});

describe('getAlarmInk — tüm MEDICINE_COLORS × metin rolleri', () => {
  it('eski düz beyaz çözüm kırmızı zeminde AA geçmiyordu (gerileme koruması)', () => {
    expect(ratio('#FFFFFF', '#FF6B6B')).toBeLessThan(MIN_TEXT_CONTRAST);
  });

  describe.each([...MEDICINE_COLORS])('zemin %s', background => {
    const ink = getAlarmInk(background);

    it('saat / tarih / başlık / ilaç adı zeminde >= 4,5:1', () => {
      expect(ratio(ink.text, background)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    });

    it('talimat ve gıda çipi yazısı çipin görünen zemininde >= 4,5:1', () => {
      expect(ratio(ink.text, ink.chipBackdrop)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
      expect(ink.chipBackdrop).toBe(
        compositeOver(
          ink.text === '#FFFFFF' ? '#000000' : '#FFFFFF',
          ALARM_CHIP_VEIL_ALPHA,
          background
        )
      );
    });

    it('hero ikonu dairesinde >= 4,5:1', () => {
      expect(ALARM_ICON_DISC_ALPHA).toBeGreaterThan(0);
      expect(ratio(ink.text, ink.iconDiscBackdrop)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    });

    it('opak koyu eylem yüzeyleri (doz etiketi, Geç mi Kaldım) zeminden bağımsız AA', () => {
      expect(ratio(ALARM_ACTION_TEXT, ALARM_ACTION_SURFACE)).toBeGreaterThanOrEqual(
        MIN_TEXT_CONTRAST
      );
    });
  });

  it('açık zeminde koyu, koyu zeminde beyaz mürekkep seçer', () => {
    expect(getAlarmInk('#FF6B6B').text).not.toBe('#FFFFFF');
    expect(getAlarmInk('#FFD93D').text).not.toBe('#FFFFFF');
    expect(getAlarmInk('#1A1A2E').text).toBe('#FFFFFF');
  });

  it('koyu zeminde çip örtüsü siyah, açık zeminde beyazdır (kontrast artar)', () => {
    expect(getAlarmInk('#1A1A2E').chipSurface).toMatch(/^rgba\(0,0,0,/);
    expect(getAlarmInk('#FF6B6B').chipSurface).toMatch(/^rgba\(255,255,255,/);
  });

  it('çözülemeyen zeminde eski davranış: beyaz mürekkep', () => {
    expect(getAlarmInk('not-a-color').text).toBe('#FFFFFF');
  });
});
