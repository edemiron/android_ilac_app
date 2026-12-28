/**
 * Builder + Utility helpers (12).
 *
 * Sprint 34.1: medicineStoreHelpers.ts 5 alt moduleye bolundu. Bu dosya
 * Builder (8) ve Utility (4) kategorilerini icerir.
 */

import type { AlarmState, MedicineLog, UserSettings } from '../../types';
import type { RescheduledSnoozeNotification } from './reschedule';
import { nowISO } from './dateTime';
// K5: kalıcı yazma kuyruğunun AsyncStorage anahtarı — hesap silme listesinde
// tek kaynaktan referans veriliyor (bkz. MEDICINE_STORE_STORAGE_KEYS).
import { STORAGE_KEYS } from '../../constants';
import { OUTBOX_STORAGE_KEY } from '../../utils/outboxStore';
import { CONSENT_STORAGE_KEY } from '../consentStore';

// =====================================================================
// BUILDER HELPERS
// =====================================================================

/**
 * clearAllData icindeki step 5 state reset blogu (7 alan).
 */
export function buildEmptyMedicineStoreState(
  defaultAlarmState: AlarmState,
  defaultUserSettings: UserSettings
): {
  medicines: never[];
  reminderTimes: never[];
  medicineLogs: never[];
  snoozes: never[];
  alarmState: AlarmState;
  settings: UserSettings;
  lastSyncAt: null;
} {
  return {
    medicines: [] as never[],
    reminderTimes: [] as never[],
    medicineLogs: [] as never[],
    snoozes: [] as never[],
    alarmState: defaultAlarmState,
    settings: defaultUserSettings,
    lastSyncAt: null,
  };
}

/**
 * importData icindeki 4-alanset state'i (medicines, reminderTimes,
 * medicineLogs, settings + lastSyncAt).
 */
export function buildValidatedSyncState<TMedicine, TReminder, TLog, TSettings>(data: {
  medicines: TMedicine[];
  reminderTimes: TReminder[];
  medicineLogs: TLog[];
  settings: TSettings;
}) {
  return {
    medicines: data.medicines,
    reminderTimes: data.reminderTimes,
    medicineLogs: data.medicineLogs,
    settings: data.settings,
    lastSyncAt: nowISO(),
  };
}

/**
 * MedicineLog base object olusturur.
 */
export function buildMedicineLogBase(
  medicineId: string,
  reminderTimeId: string,
  scheduledTime: string,
  status: MedicineLog['status'],
  note?: string,
  medicineName?: string
): Omit<MedicineLog, 'takenAt'> {
  return {
    id: '',
    medicineId,
    medicineName,
    reminderTimeId,
    scheduledTime,
    status,
    note,
    createdAt: nowISO(),
  };
}

/**
 * 'taken' durumunda takenAt ekler; diger statusler icin base'i doner.
 * `missed` ve `pending` icin de base aynen doner — takenAt yalnizca hastanin
 * dozu aldigi ANLAMINA gelir, kacirilan/bekleyen doza yazilmaz.
 */
export function withTakenAt<T extends object>(
  base: T,
  status: MedicineLog['status'],
  now: string = nowISO()
): T & { takenAt?: string } {
  return status === 'taken' ? { ...base, takenAt: now } : (base as T & { takenAt?: string });
}

/**
 * Alarm/notification ID template helper. _cleanupNotifications icindeki inline
 * `alarm-${medicineId}-${reminderTimeId}` template literal helper'a cikarildi.
 */
export function buildAlarmNotificationId(medicineId: string, reminderTimeId: string): string {
  return `alarm-${medicineId}-${reminderTimeId}`;
}

/**
 * "No drift" self-heal early return shape.
 */
export function buildSelfHealNoDriftResult<T extends object>(
  driftReport: T,
  cleanedStaleSnoozeCount: number
): T & {
  repaired: boolean;
  cancelledNotificationIds: string[];
  snoozeNotificationUpdates: RescheduledSnoozeNotification[];
} {
  return {
    ...driftReport,
    repaired: cleanedStaleSnoozeCount > 0,
    cancelledNotificationIds: [],
    snoozeNotificationUpdates: [],
  };
}

/**
 * 7 sayisal alan iceren self-heal diagnostic event context olusturur.
 */
export function buildSelfHealRepairContext(
  missingIds: readonly string[],
  configDriftIds: readonly string[],
  orphanIds: readonly string[],
  legacyIds: readonly string[],
  cancelledCount: number,
  cleanedStaleSnoozeCount: number,
  snoozeUpdateCount: number
): {
  missingCount: number;
  configDriftCount: number;
  orphanCount: number;
  legacySnoozeCount: number;
  cancelledCount: number;
  cleanedStaleSnoozeCount: number;
  snoozeUpdateCount: number;
} {
  return {
    missingCount: missingIds.length,
    configDriftCount: configDriftIds.length,
    orphanCount: orphanIds.length,
    legacySnoozeCount: legacyIds.length,
    cancelledCount,
    cleanedStaleSnoozeCount,
    snoozeUpdateCount,
  };
}

// =====================================================================
// UTILITY HELPERS
// =====================================================================

/**
 * Notification ID'leri uniq hale getirir (kume ile deduplication).
 */
export function uniqueNotificationIds(ids: string[]): string[] {
  return Array.from(new Set(ids));
}

/**
 * `clearAllData`'nin silmesi gereken AsyncStorage anahtarlari.
 *
 * ⚠️ v1.8.0 — SLICE STORE ANAHTARLARI DA BURADA.
 * v1'de ayni veri BES ayri `persist` altinda tutuluyordu; slice store'lar
 * uretimde HIC OKUNMUYOR ama yaziliyordu (ilac listesi ve doz kayitlari
 * diskte iki kopya). Slice'lar v1.8.0'da silindi, ancak yukseltilen
 * kurulumlarda o anahtarlar AsyncStorage'da DURUYOR ve yer kapliyor.
 * Buraya eklendiler ki "tum verileri temizle" gercekten temizlesin.
 */
export const MEDICINE_STORE_STORAGE_KEYS = [
  'medicine-storage',
  'medicine-store',
  'medicine-store-sync-queue',
  '@medicine_storage',
  // v1.8.0'da kaldirilan slice store'larin yetim anahtarlari:
  'ilac-app-medicines-storage',
  'ilac-app-logs-storage',
  'ilac-app-snoozes-storage',
  'ilac-app-settings-storage',
  // v2.0.1: KVKK & Tam Temizlik — yetim kalabilecek bağımsız store/servis anahtarları:
  'ilac_medical_id_v1',
  'ilac_symptom_logs_v1',
  '@ilachatirlatici_prescriptions_v1',
  // K5: kalıcı yazma kuyruğu. ⚠️ Bu anahtar SAĞLIK VERİSİ taşır (doz kayıtları
  // ve bakıcı uyarıları) — "tüm verileri temizle" / hesap silme akışında
  // temizlenmezse hasta hesabını sildikten sonra verisi cihazda kalır
  // (KVKK m.7 / GDPR Art. 17). Anahtar literal olarak değil `outboxStore`'dan
  // import ediliyor ki iki yerde ayrı yazılıp ayrışamasın.
  OUTBOX_STORAGE_KEY,
  // Rıza kaydı hesap kimliğini taşır ve kişiye aittir; hesapla birlikte gider.
  CONSENT_STORAGE_KEY,
  // Bakıcının izlediği hastaların kimliklerini taşır.
  STORAGE_KEYS.CAREGIVER_TAKEN_WATCHES,
] as const;

/**
 * AsyncStorage.multiRemove icin verilen key listesinin Promise.all wrapper'i.
 */
export function getMedicineStoreStorageKeysForRemoval(): readonly string[] {
  return MEDICINE_STORE_STORAGE_KEYS;
}
