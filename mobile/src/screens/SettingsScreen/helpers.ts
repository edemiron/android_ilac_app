/**
 * SettingsScreen — pure helpers.
 *
 * Sprint 11.4: SettingsScreen.tsx (220 satir) ek helper extraction.
 * Dev mode tap detection + dev mode config constants.
 */

/** Dev mode'a gecmek icin gereken tap sayisi. */
export const DEV_MODE_TAP_COUNT = 5;

/** Tap'ler arasi max sure (ms). */
export const DEV_MODE_TAP_TIMEOUT = 3000;

/**
 * Tap'larin zaman asimini kontrol et (dev mode sifirlama).
 */
export function isDevModeTapExpired(lastTapTime: number, now: number = Date.now()): boolean {
  return now - lastTapTime > DEV_MODE_TAP_TIMEOUT;
}
