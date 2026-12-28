/**
 * Snooze helpers (7).
 *
 * Sprint 34.1: medicineStoreHelpers.ts 5 alt moduleye bolundu. Bu dosya Snooze
 * kategorisini icerir.
 *
 * Re-export: medicineStoreHelpers.ts'ten backward compat icin disa acilir.
 */

import { getLocalDateKey, parseScheduledTime } from '../../domain/doseLog';

/**
 * Bugun icin verilen (medicineId, reminderTime) ikilisinin aktif snooze listesini getirir.
 */
export function getActiveSnoozesForReminder<
  T extends { medicineId: string; reminderTimeId: string; isActive: boolean },
>(snoozes: T[], medicineId: string, reminderTimeId: string): T[] {
  return snoozes.filter(
    s => s.medicineId === medicineId && s.reminderTimeId === reminderTimeId && s.isActive
  );
}

/**
 * ID ile eslesen snooze'u deaktif eder.
 */
export function deactivateSnoozeById<T extends { id: string; isActive: boolean }>(
  snoozes: T[],
  snoozeId: string
): T[] {
  return snoozes.map(s => (s.id === snoozeId ? { ...s, isActive: false } : s));
}

/**
 * Belirli medicine'a ait tum snooze'lari deaktif eder.
 */
export function deactivateSnoozesForMedicine<T extends { medicineId: string; isActive: boolean }>(
  snoozes: T[],
  medicineId: string
): T[] {
  return snoozes.map(s => (s.medicineId === medicineId ? { ...s, isActive: false } : s));
}

/**
 * Belirli (medicineId, reminderTimeId) icin aktif snooze bulur.
 */
export function findActiveSnoozeForReminder<
  T extends { medicineId: string; reminderTimeId: string; isActive: boolean },
>(snoozes: T[], medicineId: string, reminderTimeId: string): T | undefined {
  return snoozes.find(
    s => s.medicineId === medicineId && s.reminderTimeId === reminderTimeId && s.isActive
  );
}

/**
 * Notification ID ile eslesen aktif snooze bulur.
 */
export function findActiveSnoozeByNotificationId<
  T extends { notificationId: string; isActive: boolean },
>(snoozes: T[], notificationId: string): T | undefined {
  return snoozes.find(s => s.notificationId === notificationId && s.isActive);
}

/**
 * Iki liste arasinda ID eslesen ogeleri deaktif eder. Set-based O(N+M).
 */
export function deactivateSnoozesIntersectingWith<T extends { id: string; isActive: boolean }>(
  snoozes: T[],
  activeSnoozes: T[]
): T[] {
  const activeIds = new Set(activeSnoozes.map(s => s.id));
  return snoozes.map(s => (activeIds.has(s.id) ? { ...s, isActive: false } : s));
}

/**
 * Belirli ID set'inden hariç tutulan (exclude) snooze'lari filtreler.
 * Set-based O(N+M). cleanupStaleSnoozes step 7 inline pattern'i helper'a cikarildi.
 */
export function filterSnoozesExcluding<T extends { id: string }>(
  snoozes: T[],
  excludeIds: ReadonlySet<string>
): T[] {
  return snoozes.filter(s => !excludeIds.has(s.id));
}

// ─── Doz basina erteleme sayisi ──────────────────────────────────────────────
//
// "Bu doz kac kez ertelendi?" sorusunun TEK KAYNAGI `doseSnoozeCounts` haritasidir;
// erteleme hakki da istatistik takvimi de buradan okur. Sayi ERTELEME ANINDA artar.
// `snoozes`tan TURETILEMEZ: kayit, erteleme caldiktan birkac dakika sonra
// `cleanupStaleSnoozes` ile silinir. Calma saatinden de turetilemez: her erteleme yeni
// bir saatte calar, saate gore sayan kod her calmada hakki bastan baslatir.
//
// Harita YERELDIR (buluta gitmez): doz kaydinin semasi bulut ice aktarmada
// kati dogrulaniyor, yeni alan eski surumlerde esitlemeyi kirardi. Temizlenirse
// erteleme hakki bastan baslar. Uyum oranina girmez.

/** `doseSnoozeCounts` icinde tutulan en fazla kayit. */
const MAX_DOSE_SNOOZE_ENTRIES = 1500;

/**
 * Bir dozun harita anahtari: `<reminderTimeId>|<yyyy-MM-dd>` (YEREL gun).
 * Zaman ayristirilamazsa ve test alarminda (gercek doz degildir) `null`.
 */
export function buildDoseSnoozeKey(reminderTimeId: string, scheduledTime: string): string | null {
  const date = parseScheduledTime(scheduledTime);
  if (!reminderTimeId || reminderTimeId === 'test-reminder' || !date) return null;
  return `${reminderTimeId}|${getLocalDateKey(date)}`;
}

/**
 * Bu doz kac kez ertelendi? `doseTime` dozun kendi zamanidir, ertelemenin caldigi an DEGIL.
 *
 * `carriedCount` calan bildirimin tasidigi sayidir. Ana alarmda ve native yolda bulunmaz,
 * uygulama verisi silinince de haritadan buyuk kalir; ikisinin BUYUGU gecerlidir.
 */
export function getDoseSnoozeCount(
  counts: Record<string, number> | undefined,
  reminderTimeId: string,
  doseTime: string,
  carriedCount?: unknown
): number {
  const key = buildDoseSnoozeKey(reminderTimeId, doseTime);
  return Math.max((key && counts?.[key]) || 0, Number(carriedCount) || 0);
}

/** Haritaya bir dozun erteleme sayisini yazar; en eski kayitlari budar. */
export function recordDoseSnoozeCount(
  counts: Record<string, number> | undefined,
  key: string,
  count: number,
  maxEntries: number = MAX_DOSE_SNOOZE_ENTRIES
): Record<string, number> {
  const next: Record<string, number> = { ...(counts || {}) };
  // Yeniden eklenen anahtar sona tasinsin (budama en eskiyi atar).
  delete next[key];
  next[key] = count;

  const keys = Object.keys(next);
  for (const stale of keys.slice(0, Math.max(0, keys.length - maxEntries))) {
    delete next[stale];
  }
  return next;
}
