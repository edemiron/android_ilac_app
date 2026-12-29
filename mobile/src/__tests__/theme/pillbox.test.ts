/**
 * "Kutu" renkleri açık ve koyu temada aynı koyu yüzeydir; okunurluk her vurgu paletinde
 * ayrı ayrı sabitlenir. Durum yalnız renkle değil yazıyla da anlatılır, ama yazının kendisi de
 * okunmalıdır.
 */
import { ACCENT_LIST } from '../../theme/palettes';
import { MIN_LARGE_TEXT_CONTRAST, MIN_TEXT_CONTRAST, contrastRatio } from '../../theme/contrast';
import { getPillboxColors } from '../../theme/pillbox';

jest.mock('../../contexts/AccentContext', () => ({ useAccent: jest.fn() }));

const WHITE = '#FFFFFF';

describe('Kutu renkleri', () => {
  it('altı vurgu paletinin hepsi kapsanır', () => {
    expect(ACCENT_LIST.map(palette => palette.id).sort()).toEqual(
      ['cherry', 'forest', 'lavender', 'mint', 'ocean', 'sunset'].sort()
    );
  });

  describe.each(ACCENT_LIST.map(palette => palette.id))('%s paleti', id => {
    const colors = getPillboxColors(id);
    const ratio = (foreground: string, background: string): number => {
      const value = contrastRatio(foreground, background);
      if (value === null) throw new Error(`Çözülemeyen renk: ${foreground} / ${background}`);
      return value;
    };

    it('ana yazı ve ikinci satır yazısı zemin ve kutu gövdesi üstünde okunur', () => {
      expect(ratio(colors.ink, colors.base)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
      expect(ratio(colors.ink, colors.tray)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
      expect(ratio(colors.mutedInk, colors.base)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
      expect(ratio(colors.mutedInk, colors.tray)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    });

    it('düğme yazıları kendi zeminlerinde okunur', () => {
      expect(ratio(colors.onTake, colors.take)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
      expect(ratio(colors.onMissed, colors.missed)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
      expect(ratio(colors.onLate, colors.late)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    });

    it('"geçti" yazısı zemin üstünde, SOS yazısı beyaz düğmede okunur', () => {
      expect(ratio(colors.missedInk, colors.base)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
      expect(ratio(colors.sosInk, WHITE)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    });

    it('göz içinde kaçtı ve gecikti halkaları, kapak ve kapaktaki işaret seçilir', () => {
      expect(ratio(colors.missed, colors.well)).toBeGreaterThanOrEqual(MIN_LARGE_TEXT_CONTRAST);
      expect(ratio(colors.late, colors.well)).toBeGreaterThanOrEqual(MIN_LARGE_TEXT_CONTRAST);
      expect(ratio(colors.ink, colors.lid)).toBeGreaterThanOrEqual(MIN_LARGE_TEXT_CONTRAST);
      expect(ratio(colors.base, colors.ink)).toBeGreaterThanOrEqual(MIN_LARGE_TEXT_CONTRAST);
    });
  });

  it('bilinmeyen palet kimliğinde nane paletine düşer', () => {
    expect(getPillboxColors('yok' as never)).toEqual(getPillboxColors('mint'));
  });
});
