/**
 * caregiverService — pure helpers.
 *
 * Sprint 7.3: caregiverService.ts (534 satir) helper extraction.
 * Invite code generator + validator pure modulde — test edilebilir,
 * service dosyasi sadelestirilir.
 */

/** I, O, Q cikarilmis karakter seti (karisiklik onleme). */
export const INVITE_CODE_CHARS = '0123456789ABCDEFGHJKLMNPRSTUVWXYZ';

/**
 * @deprecated Yalnızca geriye dönük referans. Sunucu artık 12 hane üretiyor
 * (`server/functions/inviteService.js` → `INVITE_CODE_LENGTH = 12`).
 */
export const INVITE_CODE_LENGTH = 6;

/**
 * @deprecated K1 — davet kodu ARTIK SUNUCUDA üretiliyor.
 *
 * `createCaregiverInvite` callable'ı `crypto.randomBytes` + rejection sampling
 * ile 12 hane üretiyor (200.000 örnekle ölçüldü: χ²=43.15 df=32 → tekdüze,
 * 5.0444 bit/karakter = teorik maksimum, toplam 60.53 bit, uzay 1.67×10¹⁸).
 *
 * Bu fonksiyonun iki kusuru vardı:
 *   - 6 hane × 33 alfabe ≈ 1.29×10⁹ — sunucunun uzayından ~1.3 milyar kat küçük
 *   - `Math.random()` CSPRNG DEĞİL; V8 xorshift128+ durumu birkaç çıktıdan
 *     kurtarılabilir, yani gerçek entropy 39 bitin de altında olabilir
 *
 * Silinmek yerine `@deprecated` bırakıldı çünkü üç test dosyası hâlâ
 * karakter-seti/benzersizlik davranışını bunun üzerinden doğruluyor.
 * **Üretim kodunda çağrılması yasak** — bu, kaynak-tarama kapısıyla
 * kilitleniyor: `__tests__/security/inviteFlow.contract.test.ts`.
 */
export function generateInviteCode(length: number = INVITE_CODE_LENGTH): string {
  let code = '';
  for (let i = 0; i < length; i++) {
    code += INVITE_CODE_CHARS.charAt(Math.floor(Math.random() * INVITE_CODE_CHARS.length));
  }
  return code;
}

/**
 * Invite code validasyonu — büyük harf + rakam, 6-12 hane.
 *
 * Üst sınır 12'ye GENİŞLETİLDİ: sunucu artık 12 hane üretiyor ve eski
 * `{6,8}` kalıbı bunların hepsini reddederdi — yani sunucu tarafı düzeltme
 * tek başına kabul akışını tamamen kırardı. (İki tarafın birlikte değişmesi
 * gereken bir örnek.)
 *
 * Alt sınır 6 KORUNDU: sahada v2.4.0 ve öncesinden kalma 6-8 haneli kodlar
 * dolaşıyor; onları reddetmek bekleyen davetleri geçersiz kılardı.
 *
 * I, O, Q üretim alfabesinde yok ama doğrulamada bilerek engellenmiyor:
 * kullanıcı kodu elle yazarken O/0 veya I/1 karıştırabilir ve sunucudaki
 * gerçek kod bu harfleri zaten içermiyor — yanlış harf sunucuda "geçersiz"
 * olarak düşer. İstemcide ek red yalnızca hata mesajını belirsizleştirirdi.
 */
export function isValidInviteCode(code: string): boolean {
  if (!code || typeof code !== 'string') return false;
  return /^[A-Z0-9]{6,12}$/.test(code);
}

/**
 * Bakici email validasyonu (basic format check).
 */
export function isValidCaregiverEmail(email: string): boolean {
  if (typeof email !== 'string') return false;
  // Basit email regex — RFC 5322'nin tam karsiligi degil
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/**
 * Davet bitim tarihi — bugunden itibaren INVITE_EXPIRY_DAYS gun sonra.
 */
export function calculateInviteExpiry(now: Date = new Date(), expiryDays: number = 7): Date {
  const expiry = new Date(now);
  expiry.setDate(expiry.getDate() + expiryDays);
  return expiry;
}

/**
 * Davet expired mi kontrol et.
 */
export function isInviteExpired(expiresAt: Date | string, now: Date = new Date()): boolean {
  const expiry = typeof expiresAt === 'string' ? new Date(expiresAt) : expiresAt;
  return expiry.getTime() <= now.getTime();
}

/**
 * Caregiver bildirim icerigi (TR/EN) — pure helper (I/O bagimsiz).
 * Sprint 12.4: notifyCaregivers'in content builder logic'i.
 */
export interface CaregiverNotificationContent {
  title: string;
  body: string;
  type: 'missed' | 'skipped' | 'taken' | 'snoozed';
}

// v1.8.2: Basliklardaki emoji kaldirildi. Bakici bildirimleri de bir saglik
// olayini haber veriyor ve TalkBack emojiyi ("alarm saati", "ileri atlama
// dugmesi") baslikla birlikte okuyor. Ayrica dort durumun ikisi (atlandi /
// zamani gecti) kotu haber; emoji bu tonu tasiyamiyor, yalnizca gurultu
// ekliyor. Ayirt edicilik artik metnin kendisinde.
const NOTIFICATION_TEMPLATES = {
  tr: {
    missed: { title: 'İlaç zamanı geçti', bodySuffix: 'ilacını zamanında almadı.' },
    skipped: { title: 'İlaç atlandı', bodySuffix: 'ilacını atladı.' },
    taken: { title: 'İlaç alındı', bodySuffix: 'ilacını aldı.' },
    snoozed: { title: 'İlaç ertelendi', bodySuffix: 'ilacını erteledi.' },
  },
  en: {
    missed: { title: 'Medication missed', bodySuffix: 'did not take their medication on time.' },
    skipped: { title: 'Medication skipped', bodySuffix: 'skipped their medication.' },
    taken: { title: 'Medication taken', bodySuffix: 'took their medication.' },
    snoozed: { title: 'Medication snoozed', bodySuffix: 'snoozed their medication.' },
  },
} as const;

/**
 * Caregiver bildirim icerigi olustur (TR/EN lokalize).
 */
export function formatCaregiverNotification(
  type: 'missed' | 'skipped' | 'taken' | 'snoozed',
  medicineName: string,
  language: 'tr' | 'en' = 'tr'
): CaregiverNotificationContent {
  const template = NOTIFICATION_TEMPLATES[language][type];
  return {
    title: template.title,
    body: `${medicineName} ${template.bodySuffix}`,
    type,
  };
}

/**
 * Validate FCM / Expo Push token.
 * Expo Push Token: ExponentPushToken[...] veya ExpoPushToken[...] (~40 karakter)
 * FCM / APNs Token: 15-250 karakter
 */
export function isValidFcmToken(token: string | null | undefined): boolean {
  if (typeof token !== 'string') return false;
  const trimmed = token.trim();
  if (trimmed.length < 15 || trimmed.length > 250) return false;
  if (/^Expo(nent)?PushToken\[[-A-Za-z0-9_]+\]$/.test(trimmed)) {
    return true;
  }
  return /^[-A-Za-z0-9_:]+$/.test(trimmed);
}

/**
 * Caregiver relationship durumunu normalize et.
 * 'pending'|'active'|'paused'|'removed' disinda degerler 'unknown' doner.
 */
export type CaregiverStatusNormalized = 'pending' | 'active' | 'paused' | 'removed' | 'unknown';

export function normalizeCaregiverStatus(
  status: string | null | undefined
): CaregiverStatusNormalized {
  switch (status) {
    case 'pending':
    case 'active':
    case 'paused':
    case 'removed':
      return status;
    default:
      return 'unknown';
  }
}

/**
 * Caregiver bildirim tercihi acenta mi (verilen tip) kontrol et.
 * permission: 'viewSchedule' | 'viewHistory' | 'receiveAlerts'
 */
export function hasCaregiverPermission(
  permissions: Record<string, boolean> | undefined,
  permission: 'canViewSchedule' | 'canViewHistory' | 'canReceiveAlerts'
): boolean {
  if (!permissions) return false;
  return permissions[permission] === true;
}

/**
 * Bakıcı izin bayrakları — İKİ şemayı tek yerde çözer (Y4).
 *
 * Şema uyuşmazlığı: sunucu (`redeemCaregiverInvite`) davetteki izinleri iç içe
 * `permissions: { canX }` olarak yazar; hasta arayüzü
 * (`updateCaregiverRelationship`) ve tüm okuyucular ÜST DÜZEY `canX` bekler.
 * Sonuç: sunucuyla kurulmuş ilişkilerde `canViewSchedule/History` üst düzeyde
 * yoktu → bakıcı listesinde rozetler kayboluyordu.
 *
 * Çözüm (okuyan taraf yazılan şemaya uyar): üst düzey boolean varsa o kazanır
 * (hastanın en son tercihi), yoksa iç içe `permissions`, ikisi de yoksa
 * varsayılan. Varsayılanlar UYGULAYICILARLA aynıdır: `firestore.rules` bayraksız
 * ilişkide okumaya izin verir (eski davranış), sunucudaki bildirim yolu
 * (`notify.js`) ise fail-closed'dur (alert izni yoksa gönderilmez).
 */
export type CaregiverPermissionKey = 'canViewSchedule' | 'canViewHistory' | 'canReceiveAlerts';

const PERMISSION_DEFAULTS: Record<CaregiverPermissionKey, boolean> = {
  canViewSchedule: true,
  canViewHistory: true,
  canReceiveAlerts: false,
};

export function resolveCaregiverPermissions(
  relationship: object
): Record<CaregiverPermissionKey, boolean> {
  const data = (relationship ?? {}) as Record<string, unknown>;
  const nested =
    typeof data.permissions === 'object' && data.permissions !== null
      ? (data.permissions as Record<string, unknown>)
      : {};

  const out = { ...PERMISSION_DEFAULTS };
  (Object.keys(PERMISSION_DEFAULTS) as CaregiverPermissionKey[]).forEach(key => {
    const flat = data[key];
    const inner = nested[key];
    if (typeof flat === 'boolean') out[key] = flat;
    else if (typeof inner === 'boolean') out[key] = inner;
  });
  return out;
}

/** İlişki verisine çözülmüş üst düzey izin bayraklarını ekler (diğer alanlar korunur). */
export function withResolvedPermissions<T extends object>(
  data: T
): T & Record<CaregiverPermissionKey, boolean> {
  return { ...data, ...resolveCaregiverPermissions(data) };
}

// ============================================================================
// Sprint 49: inline logic extraction
// ============================================================================

/**
 * Sprint 49: Caregiver list'ten FCM token'a sahip olanlari filtrele.
 * notifyCaregivers icindeki inline `if (!relationship.caregiverFcmToken) continue`
 * pattern'i pure helper'a cikarildi.
 */
export interface CaregiverWithToken {
  caregiverFcmToken?: string | null;
  caregiverId: string;
}

export function filterCaregiversWithFcmToken<T extends CaregiverWithToken>(caregivers: T[]): T[] {
  return caregivers.filter(c => isValidFcmToken(c.caregiverFcmToken));
}

/**
 * Sprint 49: Pending invitation'lari filtrele (expiresAt > now kontrolu).
 * getPendingInvites icindeki inline status + expiry kontrolu pure helper'a cikarildi.
 */
export interface InvitationWithExpiry {
  status: string;
  expiresAt: string | Date;
}

export function filterNonExpiredInvites<T extends InvitationWithExpiry>(
  invites: T[],
  now: Date = new Date()
): T[] {
  return invites.filter(inv => inv.status === 'pending' && !isInviteExpired(inv.expiresAt, now));
}
