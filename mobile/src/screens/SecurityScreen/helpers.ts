/**
 * SecurityScreen helpers + UI constants.
 *
 * Sprint 5.3: SecurityScreen.tsx (886 satir) helper extraction.
 * Pure helpers + UI text constants ayri modulde toplandi.
 */

import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import { Vibration } from 'react-native';

export type HapticType = 'light' | 'success' | 'error';

/**
 * Haptic feedback tetikleme. Hata durumunda Vibration fallback.
 */
export function triggerHaptic(type: HapticType): void {
  try {
    const hapticType =
      type === 'success'
        ? 'notificationSuccess'
        : type === 'error'
          ? 'notificationError'
          : 'impactLight';
    ReactNativeHapticFeedback.trigger(hapticType, {
      enableVibrateFallback: true,
      ignoreAndroidSystemSettings: false,
    });
  } catch {
    Vibration.vibrate(50);
  }
}

export interface BiometricRequirementResult {
  ok: boolean;
  message?: string;
}

/**
 * Biometric toggle prerequisite check.
 * hasPin olmadan biometric acilamaz.
 * @beklemede "Biyometriden önce PIN şart" kuralı ekranda uygulanmıyor.
 */
export function checkBiometricRequirement(
  enabled: boolean,
  hasPin: boolean,
  language: 'tr' | 'en'
): BiometricRequirementResult {
  if (enabled && !hasPin) {
    return {
      ok: false,
      message:
        language === 'tr'
          ? 'Biyometrik kullanmadan önce PIN ayarlamanız gerekiyor.'
          : 'You need to set up a PIN before using biometrics.',
    };
  }
  return { ok: true };
}
