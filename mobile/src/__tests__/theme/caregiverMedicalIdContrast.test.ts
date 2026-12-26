/**
 * Bakıcı ekranlarındaki SABİT renkli dolguların üstündeki yazı/ikon kontrastı (WCAG AA 4,5:1).
 * Ham `#FFFFFF` yerine dolgudan türetilen renkler kullanılır; beyaz yalnızca hesaplanmış kontrast
 * >= 4,5:1 olduğunda kalır. (Tıbbi Kimlik modalı artık sabit dolgu taşımaz: ortak ClinicalButton ve
 * Chip tema renklerini kullanır.)
 */
import { contrastRatio, pickOnColor, MIN_TEXT_CONTRAST } from '../../theme/contrast';

const WHITE = '#FFFFFF';

describe('Bakıcı ekranları sabit dolgu kontrastı', () => {
  // Beyazın bilinçli kaldığı dolgular (hesaplanmış >= 4,5:1).
  it.each(['#DC2626', '#475569', '#334155'])('beyaz yazı %s üstünde >= 4,5:1', fill => {
    expect(contrastRatio(WHITE, fill) ?? 0).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
  });

  // Beyazın yetmediği dolgular: pickOnColor koyu mürekkep seçer ve >= 4,5:1 verir.
  it.each(['#16A34A', '#0D9488', '#25D366', '#CA8A04', '#EAB308'])(
    'pickOnColor(%s) >= 4,5:1',
    fill => {
      expect(contrastRatio(pickOnColor(fill), fill) ?? 0).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    }
  );
});
