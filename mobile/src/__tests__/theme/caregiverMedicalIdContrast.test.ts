/**
 * Bakıcı ekranları ve Tıbbi Kimlik modalındaki SABİT renkli dolguların üstündeki yazı/ikon
 * kontrastı (WCAG AA 4,5:1). Ham `#FFFFFF` yerine dolgudan türetilen renkler kullanılır;
 * beyaz yalnızca hesaplanmış kontrast >= 4,5:1 olduğunda kalır.
 */
import { contrastRatio, pickOnColor, MIN_TEXT_CONTRAST } from '../../theme/contrast';
import {
  ADD_CONTACT_FILL,
  ADD_CONTACT_ON_COLOR,
  CONTACT_CALL_FILL,
  CONTACT_CALL_ON_COLOR,
  EMERGENCY_FILL,
  EMERGENCY_ON_COLOR,
  SAVE_FILL,
  SAVE_ON_COLOR,
} from '../../components/medicalId/medicalIdColors';

const WHITE = '#FFFFFF';

describe('MedicalIdModal sabit dolgu kontrastı', () => {
  it.each([
    ['acil kırmızısı', EMERGENCY_FILL, EMERGENCY_ON_COLOR],
    ['kişi ara (yeşil)', CONTACT_CALL_FILL, CONTACT_CALL_ON_COLOR],
    ['kaydet (yeşil)', SAVE_FILL, SAVE_ON_COLOR],
    ['kişi ekle (mavi)', ADD_CONTACT_FILL, ADD_CONTACT_ON_COLOR],
  ])('%s dolgusu üstü yazı >= 4,5:1', (_ad, fill, on) => {
    expect(contrastRatio(on, fill) ?? 0).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
  });
});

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
