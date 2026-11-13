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
 * Belirli bir (medicineId, reminderTimeId, originalScheduledTime) icin
 * aktif snooze sayisini hesaplar. createSnooze icin kullanilir.
 */
export function countActiveSnoozes(
  snoozes: {
    medicineId: string;
    reminderTimeId: string;
    originalScheduledTime: string;
    isActive: boolean;
  }[],
  medicineId: string,
  reminderTimeId: string,
  originalScheduledTime: string
): number {
  return snoozes.filter(
    s =>
      s.medicineId === medicineId &&
      s.reminderTimeId === reminderTimeId &&
      s.originalScheduledTime === originalScheduledTime &&
      s.isActive
  ).length;
}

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
// `snoozes` GECICIDIR: erteleme tetiklendikten birkac dakika sonra
// `cleanupStaleSnoozes` kaydi siler. Bu yuzden "bu doz kac kez ertelendi"
// bilgisi sonradan `snoozes`tan turetilemez; doz KAYDEDILIRKEN sayilip ayri
// bir haritada (`doseSnoozeCounts`) saklanir. Istatistik takvimi buradan okur.
//
// Harita YERELDIR (buluta gitmez): doz kaydinin semasi bulut ice aktarmada
// kati dogrulaniyor, yeni alan eski surumlerde esitlemeyi kirardi. Bilgi bir
// nottur; uyum oranina girmez.

/** `doseSnoozeCounts` icinde tutulan en fazla kayit. */
export const MAX_DOSE_SNOOZE_ENTRIES = 1500;

/**
 * Bir dozun harita anahtari: `<reminderTimeId>|<yyyy-MM-dd>` (YEREL gun).
 * Zaman ayristirilamazsa `null`.
 */
export function buildDoseSnoozeKey(reminderTimeId: string, scheduledTime: string): string | null {
  const date = parseScheduledTime(scheduledTime);
  if (!reminderTimeId || !date) return null;
  return `${reminderTimeId}|${getLocalDateKey(date)}`;
}

/**
 * Bu doz (ayni hatirlatma, ayni YEREL gun) kac kez ertelendi?
 *
 * Aktif/pasif ayrimi yapilmaz: doz cozumlenirken ertelemeler pasiflestirilir
 * ama kayit hala buradadir. Onceki ertelemeler temizlenmis olabilecegi icin
 * kayit sayisi ile en buyuk `snoozeCount` degerinin BUYUGU alinir.
 */
export function countSnoozesForDose<
  T extends {
    medicineId: string;
    reminderTimeId: string;
    createdAt?: string;
    originalScheduledTime?: string;
    snoozeCount?: number;
  },
>(snoozes: T[], medicineId: string, reminderTimeId: string, scheduledTime: string): number {
  const doseDate = parseScheduledTime(scheduledTime);
  if (!doseDate) return 0;
  const doseDay = getLocalDateKey(doseDate);

  const matching = (snoozes || []).filter(s => {
    if (s.medicineId !== medicineId || s.reminderTimeId !== reminderTimeId) return false;
    const created = parseScheduledTime(s.createdAt) ?? parseScheduledTime(s.originalScheduledTime);
    return !!created && getLocalDateKey(created) === doseDay;
  });

  return matching.reduce((max, s) => Math.max(max, s.snoozeCount ?? 0), matching.length);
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
