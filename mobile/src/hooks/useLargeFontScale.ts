import * as RN from 'react-native';
import { isLargeFontScale } from '../theme/a11y';

/**
 * Sistem yazı ölçeği büyük mü (>= LARGE_FONT_SCALE_THRESHOLD)?
 *
 * Yan yana "etiket + değer" yerleşimlerini büyük yazıda dikey yığmak için.
 * `useWindowDimensions` her render'da koşulsuz çağrılır; kısmi `react-native`
 * mock'larında fonksiyon yoksa çağrı fırlatır ve varsayılan (yatay) yerleşim korunur.
 */
export function useLargeFontScale(): boolean {
  let fontScale: number | undefined;
  try {
    const dims = RN.useWindowDimensions();
    fontScale = dims?.fontScale;
  } catch {
    // Kısmi mock: varsayılan yerleşim.
  }
  return isLargeFontScale(fontScale);
}
