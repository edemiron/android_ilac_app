/**
 * Hukuki bağlantı ve rıza metni ayarları — TEK KAYNAK.
 */

/**
 * Gizlilik politikasının herkese açık adresi (https). Adres henüz belli değil
 * (docs/YAYIN_ONCESI_ACIK_MADDELER.md, A5). BOŞKEN bağlantı hiçbir yerde
 * gösterilmez: ölü bağlantı, bağlantı olmamasından kötüdür.
 */
export const PRIVACY_POLICY_URL = '';

/**
 * Rıza metninin sürümü. `components/privacy/consentCopy.ts` içindeki metnin
 * ANLAMI değişirse (yeni veri, yeni alıcı, yeni amaç) ilgili sayı artırılır:
 * eski metne verilen rıza yeni metin için geçerli sayılmaz, yeniden sorulur.
 */
export const CONSENT_TEXT_VERSION = {
  ai: 2,
  cloudSync: 1,
} as const;

/**
 * Rıza metinlerini hukukçu onayladı mı? `false` iken rıza ekranında "taslak"
 * notu görünür. Onaydan sonra `true` yapılır; metin değiştiyse yukarıdaki sürüm
 * de artırılır.
 */
export const CONSENT_TEXT_APPROVED = false;

/** Bağlantı gösterilebilir mi? Yalnız https kabul edilir. */
export function isPrivacyPolicyAvailable(url: string = PRIVACY_POLICY_URL): boolean {
  return /^https:\/\/[^\s/]+\.[^\s]+$/.test(url);
}
