/**
 * Alarm ikincil eylem yüzeyleri + Kolay Mod ana ekran düğmeleri: AA (4,5:1).
 *
 * Alarm ekranının zemini ilacın rengidir; eylem yüzeyleri opak olduğundan
 * oran zeminden bağımsızdır ve burada doğrudan hesaplanır.
 */
import {
  ALARM_ACTION_DISABLED_SURFACE,
  ALARM_ACTION_DISABLED_TEXT,
  ALARM_ACTION_SURFACE,
  ALARM_ACTION_TEXT,
} from '../../theme/a11y';
import { MIN_TEXT_CONTRAST, contrastRatio, readableOn } from '../../theme/contrast';

describe('alarm eylem yüzeyleri', () => {
  it('Ertele / Atla / Geç mi Kaldım / doz etiketi yüzeyi AA geçer', () => {
    expect(contrastRatio(ALARM_ACTION_TEXT, ALARM_ACTION_SURFACE)).toBeGreaterThanOrEqual(
      MIN_TEXT_CONTRAST
    );
  });

  it('devre dışı erteleme (hak bitti) de okunur kalır', () => {
    expect(
      contrastRatio(ALARM_ACTION_DISABLED_TEXT, ALARM_ACTION_DISABLED_SURFACE)
    ).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
  });

  it('eski beyaz-yarı-saydam çözüm kırmızı zeminde AA geçmiyordu (gerileme koruması)', () => {
    // #FF6B6B zemini üstünde düz beyaz: ölçülen ~2,5:1.
    expect(contrastRatio('#FFFFFF', '#FF6B6B')).toBeLessThan(MIN_TEXT_CONTRAST);
  });
});

describe('Kolay Mod ana ekran ikincil düğmeleri (zemin #F1F5F9)', () => {
  const SURFACE = '#F1F5F9';

  it('slate-500 (Atla) ve çoğu vurgu rengi AA geçmiyordu', () => {
    expect(contrastRatio('#64748B', SURFACE)).toBeLessThan(MIN_TEXT_CONTRAST);
  });

  it('readableOn yetersiz tercihi AA geçen metne çevirir', () => {
    const ink = readableOn(SURFACE, '#64748B', MIN_TEXT_CONTRAST);
    expect(contrastRatio(ink, SURFACE)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
  });

  it('yeterli tercih AYNEN korunur', () => {
    expect(readableOn(SURFACE, '#334155', MIN_TEXT_CONTRAST)).toBe('#334155');
  });
});
