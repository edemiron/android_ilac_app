/**
 * MedicalIdModal sabit renkleri (acil durum kartı tema'dan bağımsız kırmızı/yeşil/mavi dolgular).
 *
 * Dolgu üstü yazı/ikon rengi ham `#FFFFFF` yerine buradan gelir:
 * - Acil kırmızısı (#DC2626) üstünde beyaz 4,83:1 → WCAG AA geçer; bilinçli olarak beyaz KALIR.
 * - Yeşil (#10B981) ve mavi (#3B82F6) üstünde beyaz 2,5:1 / 3,7:1 kalır → `pickOnColor` ile
 *   koyu mürekkep seçilir (>= 4,5:1).
 * Oranlar `__tests__/theme/caregiverMedicalIdContrast.test.ts` içinde doğrulanır.
 */
import { pickOnColor } from '../../theme/contrast';

export const EMERGENCY_FILL = '#DC2626';
/** Acil kırmızısı üstü yazı/ikon: hesaplanmış kontrast 4,83:1 (>= 4,5:1) olduğu için beyaz. */
export const EMERGENCY_ON_COLOR = '#FFFFFF';

export const CONTACT_CALL_FILL = '#10B981';
export const CONTACT_CALL_ON_COLOR = pickOnColor(CONTACT_CALL_FILL);

export const SAVE_FILL = '#10B981';
export const SAVE_ON_COLOR = pickOnColor(SAVE_FILL);

export const ADD_CONTACT_FILL = '#3B82F6';
export const ADD_CONTACT_ON_COLOR = pickOnColor(ADD_CONTACT_FILL);
