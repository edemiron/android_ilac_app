/**
 * medicineStore — Sprint 4 (slice mimarisi) için mimari dokümantasyon
 *
 * Mevcut tek Zustand store'u, sorumluluklarına göre 4 mantıksal slice'a
 * ayrılacak. Her slice kendi state alanı + action setine sahip olacak.
 *
 *   1. medicinesSlice  → ilaç CRUD (addMedicine, updateMedicine, ...)
 *   2. logsSlice      → medicineLogs (alındı/atlandı/kaçırıldı)
 *   3. snoozesSlice   → erteleme (snooze, deactivate, ...)
 *   4. settingsSlice  → UserSettings + sync
 *
 * Mevcut durum: tek store, 1947 satır. Sprint 4 sonunda 4 ayrı dosyaya
 * (medicines.ts, logs.ts, snoozes.ts, settings.ts) bölünecek + slice
 * compositing yapılacak (combine + devtools).
 *
 * ŞU AN: Bu refactor başlatılmadı — riskli. Bunun yerine Sprint 4'te
 * aşağıdaki adımlar atılacak:
 *
 * 1. Her slice için types.ts + initialState.ts oluştur
 * 2. Her slice için action'ları isolated test edilebilir hale getir
 * 3. Eski tek-store'dan slice'lara action'ları taşı
 * 4. medicineStore.ts'i combine(...) ile 4 slice'dan compose et
 * 5. Test coverage korunarak böl
 *
 * NOT: Bu refactor MedicineState tipinin bileşimini değiştirir; tüm
 * hook'lar ve testler uyumlu olmalı. Davranış korunmalı.
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { STORAGE_KEYS, MEDICINE_COLORS } from '../constants';
import {
  Medicine,
  ReminderTime,
  UserSettings,
  MedicineLog,
  AlarmState,
  Snooze,
  MedicineCategory,
} from '../types';
import { calculateMedicineTimes } from '../utils/timeCalculator';
// Yeniden planlama firtinalarini tek kosuya indirir (bkz. dosya basi aciklamasi).
import { requestFullReschedule } from '../utils/notifications/rescheduleCoalescer';
// Silme kayitlarinin (tombstone) tek kaynagi — bkz. domain/deletions.ts.
import {
  EMPTY_DELETIONS,
  normalizeDeletions,
  recordDeletion,
  recordDeletions,
  resurrectionStamp,
  mergeDeletionRegistries,
  pruneDeletions,
  partitionByDeletions,
  type DeletionRegistries,
} from '../domain/deletions';
import { generateId } from '../utils/idGenerator';
import { getSyncQueue } from '../utils/syncQueue';
// Hesap sinirinda bellekten de temizlenen, kullaniciya ozel saglik verisi kaynaklari.
import { clearOutbox, enqueueOutbox, removeFromOutbox } from '../utils/outboxStore';
import { isCloudSyncAllowed, resetConsents, setActiveConsentUser } from './consentStore';
import { useMedicalIdStore } from './medicalIdStore';
import { useSymptomStore } from './symptomStore';
import {
  DEFAULT_GRACE_PERIOD_MINUTES,
  markMissedReminders as calculateMissedReminders,
} from '../utils/missedReminders';
import { validateSyncData } from '../utils/syncDataValidator';
import {
  calculateAdherenceRate,
  calculateCurrentStreak,
  filterLowStockMedicines,
  buildDoseSnoozeKey,
  getDoseSnoozeCount,
  recordDoseSnoozeCount,
  uniqueNotificationIds,
  getActiveSnoozesForReminder,
  updateMedicineInList,
  getMedicineStoreStorageKeysForRemoval,
  buildSelfHealNoDriftResult,
  buildSelfHealRepairContext,
  buildEmptyMedicineStoreState,
  buildValidatedSyncState,
  findMedicineById,
  removeMedicineById,
  deactivateSnoozeById,
  deactivateSnoozesForMedicine,
  findActiveSnoozeForReminder,
  findActiveSnoozeByNotificationId,
  getReminderTimesForMedicinePure,
  buildMedicineLogBase,
  withTakenAt,
  buildAlarmNotificationId,
  findReminderTimeById,
  filterReminderTimesByMedicine,
  hasActiveMedicineById,
  deactivateSnoozesIntersectingWith,
  hasActiveReminderTime,
  filterMedicineLogsByMedicineId,
  filterSnoozesByMedicineId,
  updateReminderTimeInList,
  filterSnoozesExcluding,
} from './medicineStoreHelpers';
import {
  analyzeNotificationDrift,
  cancelAllNotifications,
  cancelNotification,
  cancelMedicineNotifications,
  dismissNotification,
  NotificationDriftReport,
  scheduleMedicineNotification,
  scheduleSnoozeNotification,
  stopAlarmVibration,
} from '../utils/notifications';
// Bildirim kimliklerinin tek kaynagi — 'alarm-' literal'i burada uretilmez.
import { buildStockAlertBody } from '../utils/notifications/content';
import { buildSnoozeNotificationId, getAlarmNotificationId } from '../utils/notifications/ids';
// Alarm zinciri: doz cozumlendiginde bir SONRAKI calmanin kurulmasi.
import { isTodaysDoseClosed, shouldForceNextDay } from '../utils/notifications/continuity';
import { resolveNotificationBehavior } from '../utils/notifications/behavior';
import { resolveNightRepeatDates } from '../utils/notifications/nightRepeats';
// Hangi ayarin buluta gidip gitmedigi TEK KAYNAK: domain/settingsScope.ts
import { stripDeviceLocalSettings } from '../domain/settingsScope';
import { normalizeStockCount, stockUnitsPerDose } from '../domain/doseStock';
import { projectCaregiverLogs } from '../domain/caregiverLog';
import { createScopedLogger } from '../utils/logger';
import { updateWidgetData } from '../services/widgetService';
import { mirrorSnoozeRights } from '../utils/notifications/snoozeRights';
import {
  mergeMedicineLogsById,
  mergeMedicinesByUpdatedAt,
  mergeReminderTimesById,
  mergeSettingsWithUndefined,
} from './helpers/sync';
import {
  uploadAllDataToCloud,
  downloadAllDataFromCloud,
  saveMedicineToCloud,
  deleteMedicineFromCloud,
  syncDeletionsToCloud,
  saveMedicineLogToCloud,
  syncSettingsToCloud,
  deleteAllUserData,
  SyncData,
} from '../services/firestoreSync';
import { DEFAULT_USER_SETTINGS } from '../utils/defaultSettings';
import { migrateMedicineStoreState, SETTINGS_STORAGE_VERSION } from '../utils/settingsStorage';
import { recordDiagnosticEvent } from '../utils/diagnosticTelemetry';
// K5 — başarısız bulut yazımlarını KALICI kuyruğa alan sarmalayıcı.
// Döngüsel import yok: outboxFlusher yalnızca firestoreSync + firebase
// config'e bağımlı, medicineStore'a değil.
import { persistWriteOrEnqueue } from '../utils/outboxFlusher';

// Sprint 4: pure helper'lar ./helpers/* modullerine tasindi.
// medicineStore.ts — store olusturma + action dispatch + selector'lara odaklanir.
import { createDayReminderReader } from './helpers/dayReminders';
import { sanitizeMedicineData } from './helpers/sanitize';
import {
  mergeUndoOutcomes,
  planAlarmRestore,
  restoreMedicineLogs,
  withoutUndoableLogs,
  type UndoableDose,
  type UndoOutcome,
} from './helpers/doseUndo';
import {
  resolveMedicineLogArgs,
  buildMedicineLogSlotKey,
  isScheduledTimeInFuture,
  normalizeMedicineLogsBySlot,
} from './helpers/medicineLogs';
import {
  didReminderSchedulingSettingsChange,
  mergeSnoozeNotificationRescheduleUpdates,
  parseSnoozeTriggerTime,
  rescheduleActiveNotificationsFromState,
  type RescheduledSnoozeNotification,
} from './helpers/reschedule';
import {
  getSyncErrorMessage,
  applySavedMedicineCloudData,
  hasPendingMedicineImageBackfill,
  scheduleBackgroundSync,
} from './helpers/sync';

// Kategori bazlı renk ve etiket tanımları
export interface MedicineCategoryInfo {
  key: MedicineCategory;
  color: string;
  emoji: string;
  label: string;
}

export const MEDICINE_CATEGORIES: MedicineCategoryInfo[] = [
  { key: 'painkiller', color: '#FF6B6B', emoji: '💊', label: 'Ağrı Kesici' },
  { key: 'vitamin', color: '#FFD93D', emoji: '💛', label: 'Vitamin/Takviye' },
  { key: 'heart', color: '#E74C3C', emoji: '❤️', label: 'Kalp/Tansiyon' },
  { key: 'nervous', color: '#C9A0DC', emoji: '🧠', label: 'Sinir Sistemi' },
  { key: 'antibiotic', color: '#FF8C69', emoji: '🦠', label: 'Antibiyotik' },
  { key: 'respiratory', color: '#45B7D1', emoji: '🫁', label: 'Solunum' },
  { key: 'digestive', color: '#96CEB4', emoji: '🍽️', label: 'Sindirim' },
  { key: 'diabetes', color: '#4ECDC4', emoji: '💉', label: 'Diyabet' },
  { key: 'bone', color: '#98D8C8', emoji: '🦴', label: 'Kemik/Eklem' },
  { key: 'other', color: '#94A3B8', emoji: '📋', label: 'Diğer' },
];

const log = createScopedLogger('MedicineStore');

/**
 * Doz cozumlemesinin tetikledigi bildirim islerinin (iptal + sonraki calmanin
 * kurulmasi) zinciri.
 *
 * `logMedicineTaken` / `logMedicineSkipped` / `logMedicineMissed` SENKRON
 * kalmak zorunda (UI ve arka plan isleyicisi oyle cagiriyor), ama bildirim
 * isleri asenkron. Bu zincir iki sey saglar:
 *   1. Ardisik cozumlemelerin iptal/kurulum adimlari birbirinin ICINE GIRMEZ
 *      (gec gelen bir iptal, yeni kurulan alarmi dusuremez).
 *   2. Cagiranlar `whenNotificationWorkSettled()` ile isin bitmesini
 *      bekleyebilir — arka plan (headless) isleyicisi icin kritik: gorev
 *      bitince surec olebilir.
 */
let notificationWorkChain: Promise<void> = Promise.resolve();

/** Bekleyen iptal + yeniden kurulum isleri bittiginde cozulur. Asla reddetmez. */
export function whenNotificationWorkSettled(): Promise<void> {
  return notificationWorkChain;
}

/**
 * Geri alınabilir dozun kuyruktaki yedeği bu süreden önce teslim edilmez. Kaydı asıl gönderen
 * `settleUndoableDoses`tir; yedek yalnız uygulama süre dolmadan kapanırsa işe yarar. Bu yüzden
 * ekrandaki en uzun geri alma süresinden (erişilebilirlik ayarıyla 2 dakika) uzundur.
 */
const UNDO_FALLBACK_DELAY_MS = 3 * 60_000;

const DEFAULT_ALARM_STATE: AlarmState = {
  isActive: false,
};

function isAndroidPlatform(): boolean {
  return Platform?.OS === 'android';
}

export interface NotificationSelfHealResult extends NotificationDriftReport {
  repaired: boolean;
  cancelledNotificationIds: string[];
  snoozeNotificationUpdates: RescheduledSnoozeNotification[];
}

export interface DoseLogOptions {
  /**
   * Kayıt `settleUndoableDoses` çağrılana kadar buluta ve bakıcıya gitmez; o ana kadar
   * `undoDoses` ile geri alınabilir (bkz. helpers/doseUndo.ts).
   */
  undoable?: boolean;
}

export interface SettingsUpdateOptions {
  skipReschedule?: boolean;
  skipSelfHeal?: boolean;
  skipCloudSync?: boolean;
}

// MEDICINE_COLORS artık src/constants.ts'te tanımlı (Sprint 4 — slice mimarisi)
// Burada re-export ederek geriye uyumluluk korunuyor.
export { MEDICINE_COLORS } from '../constants';
// (Eski tanım kaldırıldı:)
// export const MEDICINE_COLORS = [...];

/**
 * medicineStore — uygulamanın TEK kalıcı store'u.
 *
 * ⚠️ v1.8.0 — SLICE STORE MİMARİSİ TAMAMEN KALDIRILDI
 * ══════════════════════════════════════════════════════════════════════════
 * Burada "4 mantıksal slice'a ayrılmış mimari" vardı ve `stores/slices/`
 * altında dört ayrı zustand store yaşıyordu (medicines, logs, snoozes,
 * settings). Yarım kalmış bir geçişti ve şu hale gelmişti:
 *
 *   - Slice store'ları ÜRETİMDE hiçbir yer OKUMUYORDU. Yalnızca testler
 *     okuyordu.
 *   - Bu store yine de onlara YAZIYORDU (`_useMedicinesStore.setState` üç
 *     yerde, `replaceMedicineLogs` iki yerde, `clearAll*` bir yerde).
 *   - Dördünün de KENDİ `persist`i vardı. Yani her ilaç eklemesi/silmesi ve
 *     her doz kaydı AsyncStorage'a İKİ KEZ yazılıyordu; açılışta beş store
 *     hidrate oluyordu; ilaç listesi ve doz geçmişi diskte İKİ KOPYA halinde
 *     duruyordu — birbirinden sapabilecek iki kopya.
 *
 * Yani mimari bir fayda üretmiyor, yalnızca yazma maliyeti ve bir tutarsızlık
 * riski taşıyordu. Uygulama yayında olmadığı için kademeli geçiş yerine
 * doğrudan silindi: dört slice, `slices/index.ts`, `medicineStore.combined.ts`
 * facade'ı ve bunların testleri kaldırıldı.
 *
 * Persist şeması değiştiği için sürüm 2'ye çıkıldı; göç eski state'i
 * bilinçli olarak ATIYOR (gerekçe: `utils/settingsStorage.ts` dosya başı).
 */

interface MedicineState {
  medicines: Medicine[];
  reminderTimes: ReminderTime[];
  medicineLogs: MedicineLog[];
  snoozes: Snooze[];
  /**
   * Doz basina erteleme sayisi: `<reminderTimeId>|<yyyy-MM-dd>` → kac kez.
   * YEREL; erteleme hakki ve istatistik notu buradan okunur (bkz. helpers/snoozes.ts).
   */
  doseSnoozeCounts: Record<string, number>;
  settings: UserSettings;
  alarmState: AlarmState;

  isSyncing: boolean;
  lastSyncAt: string | null;
  syncError: string | null;
  userId: string | null;

  setUserId: (userId: string | null) => void;
  syncToCloud: () => Promise<void>;
  syncFromCloud: () => Promise<void>;
  clearSyncError: () => void;

  addMedicine: (
    medicine: Omit<Medicine, 'id' | 'createdAt' | 'updatedAt' | 'isActive'> &
      Partial<Pick<Medicine, 'id' | 'customTimes' | 'isActive'>>
  ) => string;
  updateMedicine: (id: string, updates: Partial<Medicine>) => void;
  deleteMedicine: (id: string) => void;
  toggleMedicineActive: (id: string) => Promise<void>;

  updateReminderTime: (id: string, updates: Partial<ReminderTime>) => void;
  regenerateReminderTimes: (medicineId: string) => void;

  // Ortak log fonksiyonları (private - sadece internal kullanım)
  _createMedicineLog: (
    status: MedicineLog['status'],
    reminderTimeId: string,
    scheduledTime: string,
    medicineIdFallback?: string,
    note?: string
  ) => MedicineLog | null;
  _cleanupNotifications: (
    medicineId: string,
    reminderTimeId: string,
    /**
     * Cozumlenen dozun planlanan zamani. VERILIRSE iptalden sonra bu
     * hatirlatmanin bir SONRAKI calmasi kurulur (alarm zinciri).
     */
    resolvedScheduledTime?: string
  ) => { notificationId: string; activeSnoozes: Snooze[] };
  /** Hastanın kararını bakıcıya bildirir ve buluta yazar. */
  _publishDoseLog: (medicineLog: MedicineLog) => void;
  /** Kaydı geri alma süresi dolana kadar telefonda tutar. */
  _holdDoseLog: (dose: UndoableDose) => void;

  logMedicineTaken: (
    reminderTimeId: string,
    scheduledTime: string,
    medicineIdFallback?: string,
    note?: string,
    options?: DoseLogOptions
  ) => void;
  logMedicineSkipped: (
    reminderTimeId: string,
    scheduledTime: string,
    medicineIdFallback?: string,
    note?: string,
    skipReason?: string,
    skipReasonNote?: string,
    options?: DoseLogOptions
  ) => void;
  /** Geri alma süresi dolmamış dozlar. Kalıcı DEĞİL: uygulama kapanınca geri alma biter. */
  undoableDoses: UndoableDose[];
  /** Bekleyen dozları birlikte geri alır; bekleyen yoksa `null` döner. */
  undoDoses: () => UndoOutcome | null;
  /** Geri alma süresini bitirir: bekleyen kayıtlar buluta ve bakıcıya gider. */
  settleUndoableDoses: () => void;
  /**
   * Dozu "yanitlanmadi" olarak kaydeder.
   *
   * `skipped` ile KARIŞTIRILMAMALI: `skipped` hastanın verdiği KLİNİK BİR
   * KARARDIR ve yalnizca kullanici acikca secerse yazilir (bkz. v1.7.7
   * invarianti, useAlarmController.ts). `missed` bir karar degil BİR SONUÇTUR
   * — "hasta bu dozu yanitlamadi". Bu kod tabaninda zaten otomatik yaziliyor
   * (`markMissedReminders`, uygulama acilisinda), yani otomatik `missed`
   * yerlesik ve onaylanmis bir desendir.
   *
   * Kullanim: alarm erteleme haklari tukendiginde ve kullanici yanit
   * vermediginde dozun KAYITSIZ kapanmasini engellemek icin.
   */
  logMedicineMissed: (
    reminderTimeId: string,
    scheduledTime: string,
    medicineIdFallback?: string,
    note?: string
  ) => void;
  markMissedReminders: () => void;

  /** Dozun erteleme sayacini bir artirir. `createSnooze` bunu kendisi cagirir. */
  countDoseSnooze: (reminderTimeId: string, doseTime: string) => void;
  /** `originalScheduledTime` DOZUN zamanidir; ertelenmis bir calmanin saati verilmez. */
  createSnooze: (
    medicineId: string,
    reminderTimeId: string,
    originalScheduledTime: string,
    triggerTime: Date,
    notificationId: string,
    snoozeId?: string
  ) => Snooze;
  deactivateSnooze: (snoozeId: string) => void;
  deactivateSnoozesForMedicine: (medicineId: string) => void;
  getActiveSnooze: (medicineId: string, reminderTimeId: string) => Snooze | undefined;
  getSnoozeByNotificationId: (notificationId: string) => Snooze | undefined;
  cleanupStaleSnoozes: () => Promise<number>;
  runNotificationSelfHeal: () => Promise<NotificationSelfHealResult>;

  updateSettings: (updates: Partial<UserSettings>, options?: SettingsUpdateOptions) => void;

  setAlarmActive: (medicine: Medicine, reminderTime: ReminderTime, scheduledTime: string) => void;
  dismissAlarm: () => void;

  getMedicineById: (id: string) => Medicine | undefined;
  getReminderTimesForMedicine: (medicineId: string) => ReminderTime[];
  getTodayReminders: () => { medicine: Medicine; reminderTime: ReminderTime; log?: MedicineLog }[];
  getAdherenceRate: (days?: number) => number;
  getCurrentStreak: () => number;

  // Stok yönetimi
  getLowStockMedicines: () => Medicine[];
  updateMedicineStock: (medicineId: string, newCount: number) => void;
  decrementStock: (medicineId: string, amount?: number) => void;

  // Renk yönetimi
  getNextAvailableColor: () => string;

  /** Silme kayitlari (tombstone) — bkz. domain/deletions.ts. */
  deletions: DeletionRegistries;

  clearAllData: (options?: { deleteFromCloud?: boolean }) => Promise<void>;
  /**
   * Dogrulanmis veriyi store'a YAZAR ve alarmlari yeniden planlatir.
   * Gecersiz veride durumu degistirmez ve `false` doner.
   */
  importData: (data: SyncData) => boolean;
  /**
   * Yedekten geri yukleme: ONCE mevcut ilaclarin alarmlarini/ertelemelerini
   * iptal eder (eski ilaclar calmaya devam etmesin), sonra `importData`.
   * Dogrulama basarisizsa hicbir seye dokunmaz ve `false` doner.
   */
  restoreFromBackup: (data: SyncData) => Promise<boolean>;
}

/** Aynı doz için yeni bir karar gelince önceki karar artık geri alınamaz, kesinleşir. */
function settleIfHeld(
  state: Pick<MedicineState, 'undoableDoses' | 'settleUndoableDoses'>,
  replacedLog: MedicineLog | undefined
): void {
  if (state.undoableDoses.some(dose => dose.log.id === replacedLog?.id)) {
    state.settleUndoableDoses();
  }
}

// generateId is now imported from '../utils/idGenerator' - uses UUID v7

/**
 * Schedules a background sync operation.
 * Errors are logged but do not crash the app.
 */

export const useMedicineStore = create<MedicineState>()(
  persist(
    (set, get) => ({
      medicines: [],
      reminderTimes: [],
      medicineLogs: [],
      snoozes: [],
      doseSnoozeCounts: {},
      undoableDoses: [],
      settings: DEFAULT_USER_SETTINGS,
      alarmState: DEFAULT_ALARM_STATE,
      /**
       * ⚠️ v1.7.8 — SILME KAYITLARI (tombstone).
       * `medicines`/`reminderTimes` tombstone TASIMAZ (silinen kayit listeden
       * cikar, mevcut selector'lar degismez); silme bilgisi burada yasar ve
       * YALNIZCA birlestirme (merge) buna bakar. Gerekce ve dirilme zinciri:
       * src/domain/deletions.ts dosya basi.
       */
      deletions: EMPTY_DELETIONS,

      // Sync durumu
      isSyncing: false,
      lastSyncAt: null,
      syncError: null,
      userId: null,

      // Kullanıcı ID'sini ayarla
      setUserId: userId => {
        set({ userId });
        setActiveConsentUser(userId);
      },

      // Buluta senkronize et (SyncQueue ile race condition koruması)
      syncToCloud: async () => {
        const { userId } = get();

        if (!userId || userId === 'guest_local_user') {
          log.debug('Kullanici girisi yapilmamis veya misafir, sync atlaniyor');
          return;
        }
        // Rıza yokken "eşitlendi" bilgisi (`lastSyncAt`) de yazılmamalı.
        if (!(await isCloudSyncAllowed(userId))) {
          log.debug('Bulut eşitlemesi rızası yok, sync atlaniyor');
          return;
        }

        // Use SyncQueue to prevent concurrent sync operations
        return getSyncQueue().enqueue(async () => {
          const { medicines, reminderTimes, medicineLogs, undoableDoses, settings } = get();

          set({ isSyncing: true, syncError: null });

          try {
            await uploadAllDataToCloud(userId, {
              medicines,
              reminderTimes,
              medicineLogs: withoutUndoableLogs(medicineLogs, undoableDoses),
              settings,
              // v1.7.8: silme kayitlari da yuklenir; yoksa diger cihaz
              // silinen ilaci geri diriltir (bkz. domain/deletions.ts).
              deletions: get().deletions,
            });

            set({
              isSyncing: false,
              lastSyncAt: new Date().toISOString(),
            });
          } catch (error: unknown) {
            log.error('Sync hatasi', error);
            const errorMessage = error instanceof Error ? error.message : 'Senkronizasyon hatasi';
            set({
              isSyncing: false,
              syncError: errorMessage,
            });
            throw error; // Re-throw to allow caller to handle
          }
        });
      },

      // Buluttan senkronize et (SyncQueue ile race condition koruması)
      // IMPORTANT: Local ve cloud verilerini MERGE eder, üzerine yazmaz!
      syncFromCloud: async () => {
        const { userId } = get();

        if (!userId || userId === 'guest_local_user') {
          log.debug('Kullanici girisi yapilmamis veya misafir, sync atlaniyor');
          return;
        }
        if (!(await isCloudSyncAllowed(userId))) {
          log.debug('Bulut eşitlemesi rızası yok, sync atlaniyor');
          return;
        }

        // Use SyncQueue to prevent concurrent sync operations
        return getSyncQueue().enqueue(async () => {
          set({ isSyncing: true, syncError: null });

          try {
            const cloudData = await downloadAllDataFromCloud(userId);

            if (cloudData) {
              // Sprint 47: pure merge helper'lara delege.
              // NOT: `localState` eskiden IKI kez tanimlaniyordu — biri
              // indirmeden ONCE (dis kapsam), biri burada onu GOLGELEYEREK.
              // Golgeleme kaldirildi; her iki dal da kendi taze snapshot'ini
              // aliyor.
              const localState = get();

              // MERGE local ve cloud medicineLogs - duplicate'leri önle
              const mergedLogs = mergeMedicineLogsById(
                localState.medicineLogs,
                cloudData.medicineLogs
              );

              // ⚠️ v1.7.8 — SILME KAYITLARI BIRLESTIRMEDEN ONCE UYGULANIR.
              // ══════════════════════════════════════════════════════════
              // `mergeMedicinesByUpdatedAt` / `mergeReminderTimesById` bir
              // BIRLESIM (union): bulutta olmayan ama yerelde olan kayit
              // korunur. Silme icin hicbir temsil YOKTU, dolayisiyla:
              //   telefonda sil -> tablette hayatta kalir -> tablet buluta
              //   yazar -> telefona ALARMLARIYLA geri gelir.
              // Iki tarafin tombstone'lari birlestirilir, sonra hem BULUTTAN
              // gelen hem YERELDE duran silinmis kayitlar ayiklanir.
              // Ayrintili zincir: src/domain/deletions.ts dosya basi.
              const mergedDeletions: DeletionRegistries = {
                medicines: pruneDeletions(
                  mergeDeletionRegistries(
                    localState.deletions.medicines,
                    cloudData.deletions?.medicines
                  )
                ),
                reminderTimes: pruneDeletions(
                  mergeDeletionRegistries(
                    localState.deletions.reminderTimes,
                    cloudData.deletions?.reminderTimes
                  )
                ),
              };

              const cloudMedicinesAlive = partitionByDeletions(
                cloudData.medicines || [],
                mergedDeletions.medicines
              ).kept;
              const localMedicinesAlive = partitionByDeletions(
                localState.medicines,
                mergedDeletions.medicines
              );
              const cloudRemindersAlive = partitionByDeletions(
                cloudData.reminderTimes || [],
                mergedDeletions.reminderTimes
              ).kept;
              const localRemindersAlive = partitionByDeletions(
                localState.reminderTimes,
                mergedDeletions.reminderTimes
              );

              // YERELDE duran ama artik silinmis sayilan ilaclarin alarmlari
              // iptal edilir; aksi halde kayit gitmis ama alarm calmaya
              // devam eder (hayalet alarm).
              for (const removedId of localMedicinesAlive.removedIds) {
                cancelMedicineNotifications(removedId).catch(err =>
                  log.error('Silinmis ilacin alarmlari iptal edilemedi', err)
                );
              }

              // Medicines için merge - updatedAt karşılaştırması ile
              const mergedMedicines = mergeMedicinesByUpdatedAt(
                localMedicinesAlive.kept,
                cloudMedicinesAlive
              );

              // ReminderTimes için merge
              const mergedReminders = mergeReminderTimesById(
                localRemindersAlive.kept,
                cloudRemindersAlive
              );

              const mergedSettings = mergeSettingsWithUndefined(
                localState.settings,
                cloudData.settings
              );

              // Uyanma/uyku penceresi buluttan DEGISTI mi? `updateSettings`
              // bu durumda hatirlatma saatlerini yeniden uretiyor; sync yolu
              // bunu HIC yapmiyordu — bir cihazda pencere degistirilince
              // digerinde alarmlar ESKI saatlerde kaliyordu.
              const wakeSleepChangedByCloud =
                mergedSettings.wakeUpTime !== localState.settings.wakeUpTime ||
                mergedSettings.sleepTime !== localState.settings.sleepTime;

              // Bakıcı kayıtları hastanın gününe/dozuna çözülür (eski günsüz `HH:mm`
              // kayıtlar dahil; bkz. domain/caregiverLog.ts), sonra slot başına tek
              // kayıt: aynı doz için köprünün ürettiği hasta kaydı + bakıcı kaydı iki
              // kez sayılmaz (öncelik taken > skipped > missed). Bulut kaydı değişmez.
              const resolvedLogs = normalizeMedicineLogsBySlot(
                projectCaregiverLogs(mergedLogs, mergedMedicines, mergedReminders)
              );

              set({
                medicines: mergedMedicines,
                reminderTimes: mergedReminders,
                medicineLogs: resolvedLogs,
                settings: mergedSettings,
                deletions: mergedDeletions,
                isSyncing: false,
                lastSyncAt: new Date().toISOString(),
              });

              if (wakeSleepChangedByCloud) {
                get().medicines.forEach(medicine => {
                  if (medicine.isActive) {
                    get().regenerateReminderTimes(medicine.id);
                  }
                });
                log.debug('Bulut uyanma/uyku penceresi degisti, hatirlatma saatleri yenilendi', {
                  wakeUpTime: mergedSettings.wakeUpTime,
                  sleepTime: mergedSettings.sleepTime,
                });
              }

              const pendingImageBackfillIds = mergedMedicines
                .filter(hasPendingMedicineImageBackfill)
                .map(medicine => medicine.id);

              // TEK yeniden planlama firtinasi, ardindan self-heal.
              // `updateSettings` yolunda self-heal vardi, sync yolunda YOKTU:
              // buluttan gelen ilac/saat degisiklikleri sonrasi eksik veya
              // konfigurasyonu kaymis bildirimler onarilmadan kaliyordu.
              // ⚠️ v1.7.7 — firtina birlestirildi; gerekce:
              // utils/notifications/rescheduleCoalescer.ts
              requestFullReschedule(async () => {
                await rescheduleActiveNotificationsFromState(get(), updates => {
                  set(state => ({
                    snoozes: mergeSnoozeNotificationRescheduleUpdates(state.snoozes, updates),
                  }));
                });

                const healResult = await get().runNotificationSelfHeal();
                if (healResult.repaired) {
                  log.debug('Cloud senkronu sonrasi self-heal tamamlandi', {
                    missingCount: healResult.missingNotificationIds.length,
                    configDriftCount: healResult.configDriftIds.length,
                  });
                }
              }, 'cloud-sync');

              if (pendingImageBackfillIds.length > 0) {
                void getSyncQueue()
                  .enqueue(async () => {
                    set({ isSyncing: true, syncError: null });

                    try {
                      for (const medicineId of pendingImageBackfillIds) {
                        const currentMedicine = get().getMedicineById(medicineId);
                        if (!currentMedicine || !hasPendingMedicineImageBackfill(currentMedicine)) {
                          continue;
                        }

                        const savedCloudData = await saveMedicineToCloud(userId, currentMedicine);
                        set(state => ({
                          medicines: applySavedMedicineCloudData(
                            state.medicines,
                            medicineId,
                            savedCloudData
                          ),
                        }));
                      }

                      set({
                        isSyncing: false,
                        lastSyncAt: new Date().toISOString(),
                        syncError: null,
                      });
                    } catch (error) {
                      const errorMessage = getSyncErrorMessage(error);
                      set({
                        isSyncing: false,
                        syncError: errorMessage,
                      });
                      throw error;
                    }
                  })
                  .catch(error => {
                    log.error('Pending medicine image backfill failed', error);
                  });
              }
            } else {
              // Bulutta veri yoksa, mevcut verileri yükle.
              // `get()` ile GUNCEL state okunur: eskiden indirmeden ONCE
              // alinan bir snapshot kullaniliyordu (indirme sirasinda yapilan
              // degisiklikler yuklemeye girmiyordu).
              set({ isSyncing: false });
              const stateToUpload = get();
              await uploadAllDataToCloud(userId, {
                medicines: stateToUpload.medicines,
                reminderTimes: stateToUpload.reminderTimes,
                medicineLogs: withoutUndoableLogs(
                  stateToUpload.medicineLogs,
                  stateToUpload.undoableDoses
                ),
                settings: stateToUpload.settings,
                // v1.7.8: bkz. yukaridaki gerekce.
                deletions: stateToUpload.deletions,
              });
              set({ lastSyncAt: new Date().toISOString() });
            }
          } catch (error: unknown) {
            log.error('Sync hatasi', error);
            const errorMessage = error instanceof Error ? error.message : 'Senkronizasyon hatasi';
            set({
              isSyncing: false,
              syncError: errorMessage,
            });
            throw error; // Re-throw to allow caller to handle
          }
        });
      },

      // Sync hatasını temizle
      clearSyncError: () => {
        set({ syncError: null });
      },

      // İlaç ekleme — Doğrudan ve atomik state güncellemesi
      addMedicine: medicineData => {
        const id = generateId();
        const now = new Date().toISOString();
        const { settings, userId } = get();

        // 1. Sanitize — türkçe karakter fix
        const sanitizedData = sanitizeMedicineData(medicineData);

        const currentMedicines = get().medicines || [];
        const usedColors = new Set(currentMedicines.map(m => m.color));
        const availableColor =
          sanitizedData.color ||
          MEDICINE_COLORS.find(c => !usedColors.has(c)) ||
          MEDICINE_COLORS[0];

        const newMedicine: Medicine = {
          ...sanitizedData,
          id,
          color: availableColor,
          isActive: sanitizedData.isActive ?? true,
          createdAt: now,
          updatedAt: now,
        };

        const wakeUpTime = settings?.wakeUpTime || '08:00';
        const sleepTime = settings?.sleepTime || '23:00';
        const frequency = sanitizedData.frequency || 1;

        const newReminders: ReminderTime[] =
          sanitizedData.customTimes && sanitizedData.customTimes.length > 0
            ? sanitizedData.customTimes.map((time, index) => ({
                id: `${id}_${index}`,
                medicineId: id,
                time,
                isEnabled: true,
              }))
            : calculateMedicineTimes(id, {
                wakeUpTime,
                sleepTime,
                frequency,
                instruction: sanitizedData.instructions,
              }).map(time => ({
                id: generateId(),
                medicineId: id,
                time: time.time,
                isEnabled: time.isEnabled ?? true,
              }));

        set(state => ({
          medicines: [...(state.medicines || []), newMedicine],
          reminderTimes: [...(state.reminderTimes || []), ...newReminders],
        }));

        // 4. Cloud sync — mevcut kod (768-800 bloğu, satır kayması olabilir)
        if (userId) {
          void getSyncQueue()
            .enqueue(async () => {
              set({ isSyncing: true, syncError: null });

              try {
                const currentMedicine = get().getMedicineById(id);
                if (!currentMedicine) {
                  set({ isSyncing: false });
                  return;
                }

                const savedCloudData = await saveMedicineToCloud(userId, currentMedicine);
                set(state => ({
                  medicines: applySavedMedicineCloudData(state.medicines, id, savedCloudData),
                  isSyncing: false,
                  lastSyncAt: new Date().toISOString(),
                  syncError: null,
                }));
              } catch (error) {
                const errorMessage = getSyncErrorMessage(error);
                set({
                  isSyncing: false,
                  syncError: errorMessage,
                });
                throw error;
              }
            })
            .catch(error => {
              log.error('Medicine direct cloud save failed', error);
            });

          scheduleBackgroundSync(() => get().syncToCloud());
        }

        // 5. Widget update — mevcut kod
        if (isAndroidPlatform()) {
          setTimeout(() => {
            try {
              const currentMedicines = get().medicines;
              const currentReminderTimes = get().reminderTimes;
              const currentMedicineLogs = get().medicineLogs;
              updateWidgetData(currentMedicines, currentReminderTimes, currentMedicineLogs).catch(
                () => {}
              );
            } catch (e) {
              log.debug('Widget hatası (addMedicine)', e);
            }
          }, 500);
        }

        return id;
      },

      // İlaç güncelleme
      updateMedicine: (id, updates) => {
        const { userId } = get();

        // Türkçe karakter encoding sorunlarını düzelt
        const sanitizedUpdates = sanitizeMedicineData(updates);

        // Sprint 23.3: pure helper'a delege edildi (updateMedicineInList)
        set(state => ({
          medicines: updateMedicineInList(state.medicines, id, sanitizedUpdates),
        }));

        // Frekans, talimat veya özel saatler değiştiyse zamanları yeniden hesapla
        if (
          updates.frequency !== undefined ||
          updates.instructions !== undefined ||
          updates.customTimes !== undefined
        ) {
          get().regenerateReminderTimes(id);
        }

        // Medicine kaydını ve varsa görselini önce doğrudan buluta gönder.
        if (userId) {
          void getSyncQueue()
            .enqueue(async () => {
              set({ isSyncing: true, syncError: null });

              try {
                const currentMedicine = get().getMedicineById(id);
                if (!currentMedicine) {
                  set({ isSyncing: false });
                  return;
                }

                const savedCloudData = await saveMedicineToCloud(userId, currentMedicine);
                set(state => ({
                  medicines: applySavedMedicineCloudData(state.medicines, id, savedCloudData),
                  isSyncing: false,
                  lastSyncAt: new Date().toISOString(),
                  syncError: null,
                }));
              } catch (error) {
                const errorMessage = getSyncErrorMessage(error);
                set({
                  isSyncing: false,
                  syncError: errorMessage,
                });
                throw error;
              }
            })
            .catch(error => {
              log.error('Medicine direct cloud update failed', error);
            });

          scheduleBackgroundSync(() => get().syncToCloud());
        }

        // Widget'ı güncelle (güvenli mod)
        if (isAndroidPlatform()) {
          setTimeout(() => {
            try {
              const { medicines, reminderTimes, medicineLogs } = get();
              updateWidgetData(medicines, reminderTimes, medicineLogs).catch(() => {});
            } catch (e) {
              log.debug('Widget hatası (updateMedicine)', e);
            }
          }, 500);
        }
      },

      deleteMedicine: id => {
        const { userId, snoozes } = get();

        // Sprint 38: pure helper'a delege edildi
        const medicineSnoozes = filterSnoozesByMedicineId(snoozes, id);
        for (const snooze of medicineSnoozes) {
          // Kimlikler ACIKCA gecirilir: erteleme id'si
          // `snooze-<med>-<rt>-<snoozeId>` biciminde ve tire ile bolunerek
          // cozumlenemez; ustelik ilac bu cagrinin ardindan siliniyor, yani
          // store'dan da cozumlenemez. Kimlik verilmezse native alarm ARMED
          // kalir (hayalet tam ekran alarm).
          cancelNotification(snooze.notificationId, {
            medicineId: snooze.medicineId,
            reminderTimeId: snooze.reminderTimeId,
          }).catch(err => log.error('Failed to cancel stored snooze notification on delete', err));
        }

        cancelMedicineNotifications(id).catch(err =>
          log.error('Failed to cancel medicine notifications on delete', err)
        );

        get().deactivateSnoozesForMedicine(id);

        // ⚠️ v1.7.8 — SILME KAYDI (tombstone) YAZILIR.
        // Bu olmadan: diger cihaz bu ilaci yerelinde tuttugu ve merge bir
        // BIRLESIM oldugu icin ilac hayatta kaliyor, buluta geri yaziliyor ve
        // BU cihaza alarmlariyla geri geliyordu. Ilacin hatirlatma saatleri de
        // ayni sekilde diriliyordu, o yuzden onlar da isaretlenir.
        const deletedAt = new Date().toISOString();
        const deletedMedicineUpdatedAt = get().medicines.find(m => m.id === id)?.updatedAt;
        const deletedReminderTimes = get().reminderTimes.filter(rt => rt.medicineId === id);
        const deletedReminderTimeIds = deletedReminderTimes.map(rt => rt.id);
        const deletedReminderUpdatedAt = Object.fromEntries(
          deletedReminderTimes.map(rt => [rt.id, rt.updatedAt])
        );

        // Sprint 26.3 + 37.1: pure helper'a delege edildi
        set(state => ({
          medicines: removeMedicineById(state.medicines, id),
          reminderTimes: filterReminderTimesByMedicine(state.reminderTimes, id, true),
          medicineLogs: filterMedicineLogsByMedicineId(state.medicineLogs, id, true),
          snoozes: filterSnoozesByMedicineId(state.snoozes, id, true),
          deletions: {
            medicines: recordDeletion(
              state.deletions.medicines,
              id,
              deletedAt,
              deletedMedicineUpdatedAt
            ),
            reminderTimes: recordDeletions(
              state.deletions.reminderTimes,
              deletedReminderTimeIds,
              deletedAt,
              deletedReminderUpdatedAt
            ),
          },
        }));

        if (userId) {
          void getSyncQueue()
            .enqueue(async () => {
              set({ isSyncing: true, syncError: null });

              try {
                await deleteMedicineFromCloud(userId, id);
                // Tombstone'u da buluta yaz: dokumani silmek yeterli DEGIL,
                // cunku diger cihaz kaydi yerelinden geri yukler.
                await syncDeletionsToCloud(userId, get().deletions);
                set({
                  isSyncing: false,
                  lastSyncAt: new Date().toISOString(),
                  syncError: null,
                });
              } catch (error) {
                const errorMessage = getSyncErrorMessage(error);
                set({
                  isSyncing: false,
                  syncError: errorMessage,
                });
                throw error;
              }
            })
            .catch(error => {
              log.error('Medicine direct cloud delete failed', error);
            });

          scheduleBackgroundSync(() => get().syncToCloud());
        }

        // Widget'ı güncelle (güvenli mod)
        try {
          if (isAndroidPlatform()) {
            setTimeout(() => {
              const currentMedicines = get().medicines;
              const currentReminderTimes = get().reminderTimes;
              const currentMedicineLogs = get().medicineLogs;
              updateWidgetData(currentMedicines, currentReminderTimes, currentMedicineLogs).catch(
                () => {}
              );
            }, 500);
          }
        } catch (e) {
          log.debug('Widget hatası', e);
        }
      },

      // İlaç aktif/pasif
      toggleMedicineActive: async id => {
        const { userId, medicines, snoozes, settings } = get();
        // Sprint 35.1: pure helper'a delege edildi (findMedicineById)
        const medicine = findMedicineById(medicines, id);

        if (!medicine) {
          return;
        }

        const nextIsActive = !medicine.isActive;
        const updatedAt = new Date().toISOString();

        set(state => ({
          medicines: state.medicines.map(m =>
            m.id === id ? { ...m, isActive: nextIsActive, updatedAt } : m
          ),
        }));

        if (!nextIsActive) {
          // Sprint 38: pure helper'a delege edildi
          const snoozeNotificationIds = Array.from(
            new Set(
              filterSnoozesByMedicineId(snoozes, id)
                .filter(s => s.isActive)
                .map(s => s.notificationId)
            )
          );

          get().deactivateSnoozesForMedicine(id);

          await Promise.allSettled([
            cancelMedicineNotifications(id),
            ...snoozeNotificationIds.map(notificationId => cancelNotification(notificationId)),
          ]);

          log.debug('Ilac pasife alindi, alarmlar iptal edildi', {
            medicineId: id,
            cancelledSnoozes: snoozeNotificationIds.length,
          });
        } else {
          // Sprint 35.1: pure helper'a delege edildi
          const activeMedicine = findMedicineById(get().medicines, id);
          const reminderTimesToSchedule = get().reminderTimes.filter(
            reminderTime => reminderTime.medicineId === id && reminderTime.isEnabled
          );

          if (activeMedicine) {
            await Promise.allSettled(
              reminderTimesToSchedule.map(reminderTime =>
                scheduleMedicineNotification(activeMedicine, reminderTime, settings)
              )
            );
          }

          log.debug('Ilac aktife alindi, alarmlar yeniden planlandi', {
            medicineId: id,
            scheduledCount: reminderTimesToSchedule.length,
          });
        }

        if (userId) {
          scheduleBackgroundSync(() => get().syncToCloud());
        }

        // Widget'? g?ncelle
        const { medicines: currentMedicines, reminderTimes, medicineLogs } = get();
        updateWidgetData(currentMedicines, reminderTimes, medicineLogs);
      },

      // Hatırlatma zamanı güncelleme
      updateReminderTime: (id, updates) => {
        set(state => ({
          // Sprint 41.1: pure helper'a delege edildi
          reminderTimes: updateReminderTimeInList(state.reminderTimes, id, updates),
        }));
      },

      // Zamanları yeniden hesapla
      regenerateReminderTimes: medicineId => {
        const { medicines, settings, reminderTimes } = get();
        // Sprint 28.2: pure helper'a delege edildi
        const medicine = findMedicineById(medicines, medicineId);

        if (!medicine) return;

        /**
         * ⚠️ v1.7.8 — KALDIRILAN DOZ SAATLERI ICIN SILME KAYDI.
         *
         * Bu fonksiyon ilacin hatirlatma saatlerini DEGISTIRIR ve id'ler
         * deterministik (`${medicineId}_${index}`). Gunde 3 dozdan 2 doza
         * inildiginde `<med>_2` yerelden kalkiyor — ama `mergeReminderTimesById`
         * bir BIRLESIM oldugu icin bulut kopyasi hayatta kaliyor ve bir sonraki
         * senkronda GERI DONUYORDU: doktorun azalttigi doz, eski saatinde
         * calan fazladan bir alarm olarak geri geliyordu.
         * Ayrintili zincir: src/domain/deletions.ts dosya basi.
         */
        const applyReminderTimes = (otherTimes: ReminderTime[], newTimes: ReminderTime[]): void => {
          const previousTimes = reminderTimes.filter(rt => rt.medicineId === medicineId);
          const previousIds = previousTimes.map(rt => rt.id);
          const previousUpdatedAt = Object.fromEntries(
            previousTimes.map(rt => [rt.id, rt.updatedAt])
          );
          const nextIds = new Set(newTimes.map(rt => rt.id));
          const removedIds = previousIds.filter(id => !nextIds.has(id));
          const deletedAt = new Date().toISOString();

          for (const removedId of removedIds) {
            // Kaldirilan saatin alarmi da iptal edilmeli; aksi halde kayit
            // gitmis ama alarm calmaya devam eder (hayalet alarm).
            cancelNotification(getAlarmNotificationId(medicineId, removedId), {
              medicineId,
              reminderTimeId: removedId,
            }).catch(err => log.error('Kaldirilan doz saatinin alarmi iptal edilemedi', err));
          }

          set(state => ({
            // Daha once silinmis (tombstone'lu) bir id'nin yeniden olusmasi
            // = bilincli diriltme: `updatedAt` damgasi tombstone'u asar
            // (bkz. isDeleted — son yazan kazanir). Damga olmazsa kayit
            // `updatedAt`siz oldugu icin acilis senkronunda tekrar silinir
            // ve 3. doz alarmi kaybolurdu (3 -> 2 -> 3).
            reminderTimes: [
              ...otherTimes,
              ...newTimes.map(rt =>
                state.deletions.reminderTimes[rt.id]
                  ? { ...rt, updatedAt: resurrectionStamp(state.deletions.reminderTimes[rt.id]) }
                  : rt
              ),
            ],
            deletions:
              removedIds.length > 0
                ? {
                    ...state.deletions,
                    reminderTimes: recordDeletions(
                      state.deletions.reminderTimes,
                      removedIds,
                      deletedAt,
                      previousUpdatedAt
                    ),
                  }
                : state.deletions,
          }));
        };

        // CustomTimes varsa yeniden hesaplama yapma
        if (medicine.customTimes && medicine.customTimes.length > 0) {
          // Sadece customTimes'ı kullanarak zamanları güncelle — Sprint 29.1: helper'a delege
          const otherTimes = filterReminderTimesByMedicine(reminderTimes, medicineId, true);
          const newTimes = medicine.customTimes.map((time, index) => ({
            id: `${medicineId}_${index}`,
            medicineId,
            time,
            isEnabled: true,
          }));
          applyReminderTimes(otherTimes, newTimes);
          return;
        }

        // Eski zamanları kaldır — Sprint 36.1: pure helper'a delege edildi
        const otherTimes = filterReminderTimesByMedicine(reminderTimes, medicineId, true);

        // Yeni zamanları hesapla
        const newTimes = calculateMedicineTimes(medicineId, {
          wakeUpTime: settings.wakeUpTime,
          sleepTime: settings.sleepTime,
          frequency: medicine.frequency,
          instruction: medicine.instructions,
        });

        applyReminderTimes(otherTimes, newTimes);
      },

      // Ortak log oluşturma fonksiyonu - DRY prensibi
      _createMedicineLog: (
        status: MedicineLog['status'],
        reminderTimeId: string,
        scheduledTime: string,
        medicineIdFallback?: string,
        note?: string
      ): MedicineLog | null => {
        const { medicines, reminderTimes } = get();
        // Sprint 28.3: pure helper'a delege edildi (findReminderTimeById)
        const reminderTime = findReminderTimeById(reminderTimes, reminderTimeId);
        const actualMedicineId = reminderTime?.medicineId || medicineIdFallback;

        if (!actualMedicineId) {
          log.error(`_createMedicineLog (${status}): MedicineId bulunamadi!`, {
            reminderTimeId,
            medicineIdFallback,
          });
          return null;
        }

        if (!reminderTime) {
          log.warn(
            `_createMedicineLog (${status}): reminderTime bulunamadi, fallback kullaniliyor`,
            {
              reminderTimeId,
              medicineIdFallback: actualMedicineId,
            }
          );
        }

        const medicine = findMedicineById(medicines, actualMedicineId);
        const medicineName = medicine?.name;

        const baseLog = buildMedicineLogBase(
          actualMedicineId,
          reminderTimeId,
          scheduledTime,
          status,
          note,
          medicineName
        );

        // 'taken' durumunda takenAt ekle — Sprint 27.2: pure helper'a delege
        return withTakenAt({ ...baseLog, id: generateId() }, status);
      },

      // Ortak bildirim temizleme fonksiyonu
      _cleanupNotifications: (
        medicineId: string,
        reminderTimeId: string,
        resolvedScheduledTime?: string
      ) => {
        const { snoozes } = get();

        // Sprint 22.2: pure helper'a delege edildi
        const activeSnoozes = getActiveSnoozesForReminder(snoozes, medicineId, reminderTimeId);

        // Sprint 28.1: pure helper'a delege edildi
        const notificationId = buildAlarmNotificationId(medicineId, reminderTimeId);

        const runCleanupAndRearm = async () => {
          // Kimlikleri açıkça geçir: ilaç silinmişse store'dan çözümlenemez.
          await Promise.allSettled([
            cancelNotification(notificationId, { medicineId, reminderTimeId }).catch(err =>
              log.error('Failed to cancel notification', err)
            ),
            // Kimlikler ACIKCA: erteleme native alarmi da dusurulmeli.
            ...activeSnoozes.map(snooze =>
              cancelNotification(snooze.notificationId, {
                medicineId: snooze.medicineId,
                reminderTimeId: snooze.reminderTimeId,
              }).catch(err => log.error('Failed to cancel snooze notification', err))
            ),
          ]);

          if (!resolvedScheduledTime) return;

          // ⚠️ ALARM ZINCIRI — ana alarm TEK ATIMLIK. Doz cozumlendiginde
          // (alindi / atlandi / kacirildi) bir SONRAKI calmayi BURASI kurar.
          // Eskiden yalnizca AlarmScreen kuruyordu; bildirimdeki "Aldim"
          // dugmesi ve yanitsiz kalan alarm bu yoldan gectigi halde yeniden
          // kurmuyor, hasta ertesi gun hatirlatma almiyordu.
          // Gerekce ve tam liste: utils/notifications/continuity.ts.
          //
          // Kurulum IPTALDEN SONRA zincirlenir: `cancelNotification` await
          // edilmeden kurulursa gec gelen iptal yeni alarmi dusurur.
          const current = get();
          const medicine = current.medicines.find(item => item.id === medicineId);
          const reminderTime = current.reminderTimes.find(item => item.id === reminderTimeId);
          if (!medicine?.isActive || !reminderTime?.isEnabled) return;

          await scheduleMedicineNotification(
            medicine,
            reminderTime,
            current.settings,
            false,
            shouldForceNextDay(resolvedScheduledTime)
          );
        };

        notificationWorkChain = notificationWorkChain
          .then(runCleanupAndRearm)
          .catch(err => log.error('Bildirim temizligi / yeniden kurulum basarisiz', err));

        return { notificationId, activeSnoozes };
      },

      _publishDoseLog: medicineLog => {
        const { userId, medicines } = get();
        if (!userId) return;

        const medicine = findMedicineById(medicines, medicineLog.medicineId);
        const { status, scheduledTime } = medicineLog;
        if (medicine && (status === 'taken' || status === 'skipped')) {
          import('../services/caregiverNotificationService').then(
            ({ notifyCaregiversAboutMedicineStatus }) => {
              notifyCaregiversAboutMedicineStatus(
                userId,
                medicine.name,
                scheduledTime,
                status
              ).catch(err => log.error('Bakıcı bildirimi hatası', err));
            }
          );
        }

        // ⚠️ K5 — başarısız bulut yazımı KALICI kuyruğa gider.
        // Eski desen `.catch(err => log.error('Failed to save log to cloud'))`
        // idi: hata yalnızca loglanıyor, yazım KALICI OLARAK KAYBOLUYORDU.
        // `memoryLocalCache()` yüzünden Firestore'un kendi offline kuyruğu da
        // yok; yani çevrimdışı atlanan bir doz buluta hiç gitmiyordu.
        // Artık NetInfo bağlantı döndüğünde veya uygulama ön plana
        // geldiğinde teslim ediliyor (bkz. utils/outboxFlusher.ts).
        // İdempotent: hedef doküman kimliği `medicineLog.id`, yeniden
        // teslim çift kayıt üretmez.
        persistWriteOrEnqueue(
          'medicineLog',
          medicineLog.id,
          { userId, medicineLog },
          async () => {
            await saveMedicineLogToCloud(userId, medicineLog);
            // Geri alınabilir dozun kuyruktaki yedeğine artık gerek yok.
            await removeFromOutbox('medicineLog', medicineLog.id);
          },
          'Doz logu buluta yazılamadı'
        );
      },

      _holdDoseLog: dose => {
        const { userId } = get();
        set(state => ({ undoableDoses: [...state.undoableDoses, dose] }));
        if (!userId) return;

        const backUp = async () => {
          // Misafirin ya da bulut izni vermeyenin kaydı zaten gitmez: yedeği kuyrukta asılı kalırdı.
          if (!(await isCloudSyncAllowed(userId))) return;
          if (!get().undoableDoses.includes(dose)) return;
          await enqueueOutbox(
            'medicineLog',
            dose.log.id,
            { userId, medicineLog: dose.log },
            dose.markedAt + UNDO_FALLBACK_DELAY_MS
          );
        };
        backUp().catch(err => log.error('Geri alınabilir doz kuyruğa yedeklenemedi', err));
      },

      settleUndoableDoses: () => {
        const { undoableDoses } = get();
        if (undoableDoses.length === 0) return;
        set({ undoableDoses: [] });
        undoableDoses.forEach(dose => get()._publishDoseLog(dose.log));
      },

      undoDoses: () => {
        const { undoableDoses, doseSnoozeCounts, medicines, settings } = get();
        if (undoableDoses.length === 0) return null;

        const now = new Date();
        const plans = undoableDoses.map(dose => {
          const { medicineId, reminderTimeId, scheduledTime } = dose.log;
          const createLateRing = (triggerTime: Date): Snooze => {
            const id = generateId();
            return {
              id,
              medicineId,
              reminderTimeId,
              originalScheduledTime: scheduledTime,
              triggerTime: triggerTime.toISOString(),
              notificationId: buildSnoozeNotificationId(medicineId, reminderTimeId, id),
              snoozeCount: getDoseSnoozeCount(doseSnoozeCounts, reminderTimeId, scheduledTime),
              isActive: true,
              createdAt: now.toISOString(),
            };
          };
          const medicine = findMedicineById(medicines, medicineId);
          const repeatsAfter = (rangAt: Date) =>
            medicine
              ? resolveNightRepeatDates(
                  resolveNotificationBehavior(medicine, settings, rangAt),
                  rangAt
                )
              : [];
          return planAlarmRestore(dose, now, createLateRing, repeatsAfter);
        });
        const revived = plans.flatMap(plan => plan.snoozes);

        set(state => ({
          undoableDoses: [],
          medicineLogs: restoreMedicineLogs(state.medicineLogs, undoableDoses),
          snoozes: [
            ...filterSnoozesExcluding(state.snoozes, new Set(revived.map(snooze => snooze.id))),
            ...revived,
          ],
        }));

        undoableDoses.forEach(({ log: undone, stockTaken }) => {
          removeFromOutbox('medicineLog', undone.id).catch(err =>
            log.error('Geri alınan doz kuyruktan çıkarılamadı', err)
          );
          if (stockTaken === 0) return;
          const medicine = get().getMedicineById(undone.medicineId);
          if (!medicine) return;
          get().updateMedicineStock(medicine.id, (medicine.stockCount ?? 0) + stockTaken);
          import('@notifee/react-native')
            .then(({ default: notifee }) => notifee.cancelNotification(`stock_${medicine.id}`))
            .catch(err => log.warn('Stok bildirimi kaldırılamadı', err));
        });

        // İptal işleri hâlâ sürüyor olabilir: alarmlar aynı sıranın SONUNA kurulur.
        const toSchedule = plans.flatMap(plan => plan.toSchedule);
        const rearm = async () => {
          const { medicines, reminderTimes, medicineLogs, settings } = get();
          for (const { log: undone } of undoableDoses) {
            const medicine = findMedicineById(medicines, undone.medicineId);
            const reminderTime = findReminderTimeById(reminderTimes, undone.reminderTimeId);
            if (!medicine?.isActive || !reminderTime?.isEnabled) continue;

            await scheduleMedicineNotification(
              medicine,
              reminderTime,
              settings,
              false,
              isTodaysDoseClosed(medicineLogs, reminderTime.id)
            );
            for (const snooze of toSchedule) {
              if (snooze.reminderTimeId !== reminderTime.id) continue;
              await scheduleSnoozeNotification({
                medicine,
                reminderTime,
                snoozeId: snooze.id,
                originalScheduledTime: snooze.originalScheduledTime,
                snoozeCount: snooze.snoozeCount,
                settings,
                triggerTime: new Date(snooze.triggerTime),
              });
            }
          }
        };
        notificationWorkChain = notificationWorkChain
          .then(rearm)
          .catch(err => log.error('Geri alınan dozun alarmı kurulamadı', err));

        return mergeUndoOutcomes(plans.map(plan => plan.outcome));
      },

      // İlaç alındı olarak logla — Sprint 4 devamı: wrapper pattern.
      // _createMedicineLog helper'ı medicineStore.ts'te kalır (semantik
      // çözümleme: medicineId fallback, note, status). medicineLogs slice'a
      // bulk replace ile delege edilir (normalize wrapper'da).
      logMedicineTaken: (reminderTimeId, scheduledTime, medicineIdFallback, note, options) => {
        log.debug('logMedicineTaken called', { reminderTimeId, scheduledTime });

        const { medicines, reminderTimes, medicineLogs } = get();

        // ⚠️ v1.7.6 — AYNI DOZ İÇİN İKİNCİ ÇAĞRI YAN ETKİ ÜRETMEZ.
        //
        // `medicineLogs` aşağıda `normalizeMedicineLogsBySlot` ile slot bazında
        // teklileştiriliyor, dolayısıyla doz TABLOSU zaten çift kayıt almıyordu.
        // Ama bu fonksiyonun DİĞER yan etkileri koşulsuz çalışıyordu:
        //   - `decrementStock` → her çağrıda stoktan bir hap daha düşüyordu
        //   - `saveMedicineLogToCloud` → her çağrıda bir Firestore yazması
        //   - `notifyCaregiversAboutMedicineStatus` → her çağrıda bakıcıya push
        //
        // v1.7.6'da onarılan sonsuz döngü hatasında (bkz.
        // utils/notifications/alarmDedup.ts) tam ekran alarm 20+ kez açıldı ve
        // kullanıcı her seferinde "Şimdi Al"a bastı. Gerçek bir ilaçta bu,
        // stoktan 20 hap düşmesi ve bakıcıya 20 bildirim gitmesi demekti.
        //
        // Bir daha böyle bir döngü olsa bile VERİ bozulmasın: aynı doz zaten
        // çözümlenmişse burada dururuz. (`skipped` → `taken` geçişi hâlâ
        // çalışır; yalnızca AYNI duruma ikinci geçiş engellenir.)
        const takenSlotKey = buildMedicineLogSlotKey(reminderTimeId, scheduledTime);
        const slotLogs = medicineLogs.filter(
          entry =>
            buildMedicineLogSlotKey(entry.reminderTimeId, entry.scheduledTime) === takenSlotKey
        );
        if (slotLogs.some(entry => entry.status === 'taken')) {
          log.warn('Bu doz zaten alindi olarak kayitli, yan etkiler tekrarlanmadi', {
            reminderTimeId,
            scheduledTime,
          });
          return;
        }

        const [replacedLog] = normalizeMedicineLogsBySlot(slotLogs);
        settleIfHeld(get(), replacedLog);

        // 1. Future guard (Günün tüm dozları erkenden alınabilir, sadece sonraki günlerin dozları engellenir)
        if (isScheduledTimeInFuture(scheduledTime, new Date(), 24 * 60 * 60 * 1000)) {
          log.warn('Gelecekteki günün dozu erkenden alindi olarak isaretlenemedi', {
            reminderTimeId,
            scheduledTime,
          });
          return;
        }

        // 2. resolveMedicineLogArgs ile semantik çözümleme (helper)
        const resolvedArgs = resolveMedicineLogArgs(
          reminderTimeId,
          medicines,
          reminderTimes,
          medicineIdFallback,
          note
        );

        // 3. _createMedicineLog ile medicineLog objesi üret (helper)
        const medicineLog = get()._createMedicineLog(
          'taken',
          reminderTimeId,
          scheduledTime,
          resolvedArgs.medicineIdFallback,
          resolvedArgs.note
        );
        if (!medicineLog) return;

        // 4. _cleanupNotifications (helper)
        const { notificationId, activeSnoozes } = get()._cleanupNotifications(
          medicineLog.medicineId,
          reminderTimeId,
          scheduledTime
        );

        // 6. medicineLogs normalize edilir ve TEK store'a yazilir.
        const normalizedLogs = normalizeMedicineLogsBySlot([...medicineLogs, medicineLog]);
        set(state => ({
          medicineLogs: normalizedLogs,
          // Sprint 30.1: pure helper'a delege edildi
          snoozes: deactivateSnoozesIntersectingWith(state.snoozes, activeSnoozes),
        }));

        log.debug('Ilac alindi, bildirimler iptal edildi', {
          notificationId,
          cancelledSnoozes: activeSnoozes.length,
        });

        // 8. decrementStock (sadece taken'da): dozun adedi kadar
        const readMedicine = () => get().getMedicineById(medicineLog.medicineId);
        const medicine = readMedicine();
        if (medicine) get().decrementStock(medicine.id, stockUnitsPerDose(medicine));
        const stockTaken = (medicine?.stockCount ?? 0) - (readMedicine()?.stockCount ?? 0);

        // 9. Bakıcı bildirimi + bulut
        if (options?.undoable) {
          get()._holdDoseLog({
            log: medicineLog,
            replacedLog,
            stockTaken,
            snoozes: activeSnoozes,
            markedAt: Date.now(),
          });
        } else {
          get()._publishDoseLog(medicineLog);
        }

        // 10. Widget update (mevcut kod)
        if (isAndroidPlatform()) {
          setTimeout(() => {
            try {
              const { medicines, reminderTimes, medicineLogs: currentLogs } = get();
              updateWidgetData(medicines, reminderTimes, currentLogs).catch(() => {});
            } catch (e) {
              log.debug('Widget hatası (logMedicineTaken)', e);
            }
          }, 500);
        }
      },

      // İlaç atlandı olarak logla — Sprint 4 devamı: wrapper pattern.
      // logMedicineTaken ile aynı yapı, fark: decrementStock yok, status='skipped'.
      logMedicineSkipped: (
        reminderTimeId,
        scheduledTime,
        medicineIdFallback,
        note,
        skipReason,
        skipReasonNote,
        options
      ) => {
        log.debug('logMedicineSkipped called', { reminderTimeId, scheduledTime, skipReason });

        const { medicines, reminderTimes, medicineLogs } = get();

        // ⚠️ v1.7.6 — `logMedicineTaken` ile ayni gerekce: ayni dozu ikinci kez
        // atlamak bulut yazmasi ve bakici bildirimi tekrarlamamali.
        const skippedSlotKey = buildMedicineLogSlotKey(reminderTimeId, scheduledTime);
        const slotLogs = medicineLogs.filter(
          entry =>
            buildMedicineLogSlotKey(entry.reminderTimeId, entry.scheduledTime) === skippedSlotKey
        );
        if (slotLogs.some(entry => entry.status === 'skipped')) {
          log.warn('Bu doz zaten atlandi olarak kayitli, yan etkiler tekrarlanmadi', {
            reminderTimeId,
            scheduledTime,
          });
          return;
        }
        const [replacedLog] = normalizeMedicineLogsBySlot(slotLogs);
        settleIfHeld(get(), replacedLog);

        const resolvedArgs = resolveMedicineLogArgs(
          reminderTimeId,
          medicines,
          reminderTimes,
          medicineIdFallback,
          note
        );
        const medicineLog = get()._createMedicineLog(
          'skipped',
          reminderTimeId,
          scheduledTime,
          resolvedArgs.medicineIdFallback,
          resolvedArgs.note
        );

        if (!medicineLog) return;
        if (skipReason) {
          medicineLog.skipReason = skipReason;
        }
        if (skipReasonNote) {
          medicineLog.skipReasonNote = skipReasonNote;
        }

        const { notificationId, activeSnoozes } = get()._cleanupNotifications(
          medicineLog.medicineId,
          reminderTimeId,
          scheduledTime
        );

        const normalizedLogs = normalizeMedicineLogsBySlot([...medicineLogs, medicineLog]);
        // Sprint 30.1: pure helper'a delege edildi
        set(state => ({
          medicineLogs: normalizedLogs,
          snoozes: deactivateSnoozesIntersectingWith(state.snoozes, activeSnoozes),
        }));

        log.debug('Ilac atlandi, bildirimler iptal edildi', {
          notificationId,
          cancelledSnoozes: activeSnoozes.length,
        });

        if (options?.undoable) {
          get()._holdDoseLog({
            log: medicineLog,
            replacedLog,
            stockTaken: 0,
            snoozes: activeSnoozes,
            markedAt: Date.now(),
          });
        } else {
          get()._publishDoseLog(medicineLog);
        }

        // Widget'ı güncelle (ilaç atlandı)
        if (isAndroidPlatform()) {
          setTimeout(() => {
            try {
              const { medicines, reminderTimes, medicineLogs: currentLogs } = get();
              updateWidgetData(medicines, reminderTimes, currentLogs).catch(() => {});
            } catch (e) {
              log.debug('Widget hatası (logMedicineSkipped)', e);
            }
          }, 500);
        }
      },

      logMedicineMissed: (reminderTimeId, scheduledTime, medicineIdFallback, note) => {
        log.debug('logMedicineMissed called', { reminderTimeId, scheduledTime });

        const { userId, medicines, reminderTimes, medicineLogs } = get();

        // ⚠️ BU SLOT İÇİN HERHANGİ BİR KAYIT VARSA HİÇBİR ŞEY YAZMA.
        //
        // İki ayrı tehlike var:
        //   1. `taken`/`skipped` zaten varsa hastanın verdiği kararın ÜZERİNE
        //      yazmak, uyum raporunda "aldım" denmiş dozu "kaçırdı" gösterirdi.
        //      Kullanıcı zamanlayıcı tetiklenmeden bir an önce "Aldım"a
        //      bastıysa tam olarak bu olurdu.
        //   2. `missed` zaten varsa yan etkiler (bulut yazması + bakıcı push)
        //      gereksiz yere tekrarlardı — `logMedicineTaken`'ın v1.7.6'da
        //      onardığı 20+ kez açılan tam ekran alarm sınıfı hata.
        //
        // `normalizeMedicineLogsBySlot` slot başına tek kayıt tuttuğu için
        // mevcut kaydı bulmak yeterli.
        const missedSlotKey = buildMedicineLogSlotKey(reminderTimeId, scheduledTime);
        const existingForSlot = medicineLogs.find(
          entry =>
            buildMedicineLogSlotKey(entry.reminderTimeId, entry.scheduledTime) === missedSlotKey
        );
        if (existingForSlot) {
          log.warn('Bu doz zaten kayitli, missed yazilmadi', {
            reminderTimeId,
            scheduledTime,
            existingStatus: existingForSlot.status,
          });
          return;
        }

        const resolvedArgs = resolveMedicineLogArgs(
          reminderTimeId,
          medicines,
          reminderTimes,
          medicineIdFallback,
          note
        );
        const medicineLog = get()._createMedicineLog(
          'missed',
          reminderTimeId,
          scheduledTime,
          resolvedArgs.medicineIdFallback,
          resolvedArgs.note
        );

        if (!medicineLog) return;

        const medicine = findMedicineById(medicines, medicineLog.medicineId);

        // Bakıcı bildirimi — `markMissedReminders` ile aynı 'missed' semantiği.
        if (userId && medicine) {
          import('../services/caregiverNotificationService').then(
            ({ notifyCaregiversAboutMedicineStatus }) => {
              notifyCaregiversAboutMedicineStatus(
                userId,
                medicine.name,
                scheduledTime,
                'missed'
              ).catch(err => log.error('Bakıcı missed bildirimi hatası', err));
            }
          );
        }

        const { notificationId, activeSnoozes } = get()._cleanupNotifications(
          medicineLog.medicineId,
          reminderTimeId,
          scheduledTime
        );

        set(state => ({
          medicineLogs: normalizeMedicineLogsBySlot([...state.medicineLogs, medicineLog]),
          snoozes: deactivateSnoozesIntersectingWith(state.snoozes, activeSnoozes),
        }));

        log.debug('Doz kacirildi olarak kaydedildi, bildirimler iptal edildi', {
          notificationId,
          cancelledSnoozes: activeSnoozes.length,
        });

        if (userId) {
          // K5 — auto-snooze'un yazdığı `missed` kaydı da kalıcı kuyruğa
          // gider. Bu yol özellikle kritik: erteleme hakları bitip alarm
          // yanıtsız kapandığında yazılan TEK kayıt budur. Bağlantı yokken
          // kaybolursa hem bulutta iz kalmaz hem de bakıcı hiç haberdar
          // olmaz — yani sessiz kaçırılan doz geri gelmiş olur.
          persistWriteOrEnqueue(
            'medicineLog',
            medicineLog.id,
            { userId, medicineLog },
            () => saveMedicineLogToCloud(userId, medicineLog),
            'Kaçırılan doz logu buluta yazılamadı'
          );
        }

        // Widget'ı güncelle (ilaç kaçırıldı)
        if (isAndroidPlatform()) {
          setTimeout(() => {
            try {
              const { medicines, reminderTimes, medicineLogs: currentLogs } = get();
              updateWidgetData(medicines, reminderTimes, currentLogs).catch(() => {});
            } catch (e) {
              log.debug('Widget hatası (logMedicineMissed)', e);
            }
          }, 500);
        }
      },

      markMissedReminders: () => {
        const { medicines, reminderTimes, medicineLogs, snoozes, userId } = get();

        const missedLogs = calculateMissedReminders(
          medicines,
          reminderTimes,
          medicineLogs,
          new Date(),
          DEFAULT_GRACE_PERIOD_MINUTES,
          snoozes
        );

        if (missedLogs.length > 0) {
          set(state => ({
            medicineLogs: normalizeMedicineLogsBySlot([...state.medicineLogs, ...missedLogs]),
          }));

          if (userId) {
            for (const missedLog of missedLogs) {
              // K5 — toplu `missed` doldurması da kalıcı kuyruğa gider.
              // NOT: bu yol yalnızca BUGÜNÜ ve DÜNÜ dolduruyor (`missedReminders.ts`);
              // uygulama iki günden uzun açılmazsa aradaki günler kayıtsız kalır.
              persistWriteOrEnqueue(
                'medicineLog',
                missedLog.id,
                { userId, medicineLog: missedLog },
                () => saveMedicineLogToCloud(userId, missedLog),
                'Kaçırılan doz logu buluta yazılamadı'
              );

              // Sprint 32: pure helper'a delege edildi (findMedicineById)
              const medicine = findMedicineById(medicines, missedLog.medicineId);
              if (!medicine) {
                continue;
              }

              import('../services/caregiverNotificationService').then(
                ({ notifyCaregiversAboutMedicineStatus }) => {
                  notifyCaregiversAboutMedicineStatus(
                    userId,
                    medicine.name,
                    missedLog.scheduledTime,
                    'missed'
                  ).catch(err => log.error('Bakıcı missed bildirimi hatası', err));
                }
              );
            }
          }
        }
      },

      countDoseSnooze: (reminderTimeId, doseTime) => {
        const key = buildDoseSnoozeKey(reminderTimeId, doseTime);
        if (!key) return;
        set(state => ({
          doseSnoozeCounts: recordDoseSnoozeCount(
            state.doseSnoozeCounts,
            key,
            (state.doseSnoozeCounts?.[key] ?? 0) + 1
          ),
        }));
      },

      createSnooze: (
        medicineId,
        reminderTimeId,
        originalScheduledTime,
        triggerTime,
        notificationId,
        snoozeId
      ) => {
        const { doseSnoozeCounts, settings } = get();
        const usedCount = getDoseSnoozeCount(
          doseSnoozeCounts,
          reminderTimeId,
          originalScheduledTime
        );

        if (usedCount >= settings.maxSnoozeCount) {
          log.warn('Max snooze limiti aşıldı', {
            medicineId,
            usedCount,
            maxSnoozeCount: settings.maxSnoozeCount,
          });
          throw new Error(
            `Maximum ${settings.maxSnoozeCount} kez erteleme yapılabilir. Lütfen ilacı alın veya atlayın.`
          );
        }

        get().countDoseSnooze(reminderTimeId, originalScheduledTime);

        const newSnooze: Snooze = {
          id: snoozeId || generateId(),
          medicineId,
          reminderTimeId,
          originalScheduledTime,
          triggerTime: triggerTime.toISOString(),
          notificationId,
          snoozeCount: usedCount + 1,
          isActive: true,
          createdAt: new Date().toISOString(),
        };

        set(state => ({
          snoozes: [...state.snoozes, newSnooze],
        }));

        log.debug('Snooze olusturuldu', {
          snoozeId: newSnooze.id,
          snoozeCount: newSnooze.snoozeCount,
          maxSnoozeCount: settings.maxSnoozeCount,
        });
        return newSnooze;
      },

      deactivateSnooze: snoozeId => {
        // Sprint 27.1: pure helper'a delege edildi
        set(state => ({
          snoozes: deactivateSnoozeById(state.snoozes, snoozeId),
        }));
        log.debug('Snooze deaktif edildi', { snoozeId });
      },

      deactivateSnoozesForMedicine: medicineId => {
        // Sprint 27.1: pure helper'a delege edildi
        set(state => ({
          snoozes: deactivateSnoozesForMedicine(state.snoozes, medicineId),
        }));
        log.debug('Ilaca ait tum snoozelar deaktif edildi', { medicineId });
      },

      // Sprint 27.1: pure helper'a delege edildi
      getActiveSnooze: (medicineId, reminderTimeId) => {
        return findActiveSnoozeForReminder(get().snoozes, medicineId, reminderTimeId);
      },

      // Sprint 27.1: pure helper'a delege edildi
      getSnoozeByNotificationId: notificationId => {
        return findActiveSnoozeByNotificationId(get().snoozes, notificationId);
      },

      cleanupStaleSnoozes: async () => {
        const { snoozes, medicines, reminderTimes } = get();
        const now = new Date();
        // Çalmış erteleme, yanıt süresi dolana kadar kaçan doz hesabının dayanağıdır.
        const staleThreshold = DEFAULT_GRACE_PERIOD_MINUTES * 60 * 1000;

        const staleSnoozes = snoozes.filter(s => {
          if (!s.isActive) return false;

          const triggerTime = parseSnoozeTriggerTime(s.triggerTime);
          const isStale = !triggerTime || triggerTime.getTime() + staleThreshold <= now.getTime();

          // Sprint 29.2: pure helper'a delege edildi (hasActiveMedicineById)
          const medicineExists = hasActiveMedicineById(medicines, s.medicineId);
          // Sprint 31.1: pure helper'a delege edildi (hasActiveReminderTime)
          const reminderTimeExists = hasActiveReminderTime(
            reminderTimes,
            s.reminderTimeId,
            s.medicineId
          );

          return isStale || !medicineExists || !reminderTimeExists;
        });

        if (staleSnoozes.length === 0) {
          return 0;
        }

        for (const snooze of staleSnoozes) {
          // Doz yeniden ertelendiyse native alarm ve gece yinelemeleri YENI ertelemenindir
          // (hatirlatma basina tek yuva); yalnizca eski bildirim kapatilir.
          const isSnoozedAgain = snoozes.some(
            other =>
              other.isActive &&
              other.reminderTimeId === snooze.reminderTimeId &&
              !staleSnoozes.includes(other)
          );
          if (isSnoozedAgain) {
            await dismissNotification(snooze.notificationId);
            continue;
          }
          try {
            // Kimlikler ACIKCA: bayat erteleme kaydinin ilaci/hatirlatmasi
            // silinmis olabilir, store'dan cozumlenemez.
            await cancelNotification(snooze.notificationId, {
              medicineId: snooze.medicineId,
              reminderTimeId: snooze.reminderTimeId,
            });
          } catch {
            log.debug('Stale snooze notification zaten yok', {
              notificationId: snooze.notificationId,
            });
          }
        }

        const staleIds = new Set(staleSnoozes.map(s => s.id));
        // Sprint 40.2: pure helper'a delege edildi
        set(state => ({
          snoozes: filterSnoozesExcluding(state.snoozes, staleIds),
        }));

        log.debug('Stale snooze temizligi tamamlandi', { cleanedCount: staleSnoozes.length });
        return staleSnoozes.length;
      },

      runNotificationSelfHeal: async () => {
        try {
          const cleanedStaleSnoozes = await get().cleanupStaleSnoozes();
          const driftReport = await analyzeNotificationDrift(get());

          if (!driftReport.hasDrift) {
            void recordDiagnosticEvent({
              scope: 'self-heal',
              level: 'info',
              message: 'Notification self-heal found no drift',
              context: {
                cleanedStaleSnoozeCount: cleanedStaleSnoozes,
              },
            });
            // Sprint 24.3: pure helper'a delege edildi
            return buildSelfHealNoDriftResult(driftReport, cleanedStaleSnoozes);
          }

          // Sprint 22.2: pure helper'a delege edildi (uniqueNotificationIds)
          const cancelledNotificationIds = uniqueNotificationIds([
            ...driftReport.orphanTriggerIds,
            ...driftReport.legacySnoozeNotificationIds,
          ]);

          await Promise.allSettled(
            cancelledNotificationIds.map(notificationId => cancelNotification(notificationId))
          );

          const snoozeNotificationUpdates: RescheduledSnoozeNotification[] = [];
          await rescheduleActiveNotificationsFromState(get(), updates => {
            snoozeNotificationUpdates.push(...updates);
            set(state => ({
              snoozes: mergeSnoozeNotificationRescheduleUpdates(state.snoozes, updates),
            }));
          });

          // Sprint 24.3: pure helper'a delege edildi (buildSelfHealRepairContext)
          void recordDiagnosticEvent({
            scope: 'self-heal',
            level: 'info',
            message: 'Notification self-heal repaired drift',
            context: buildSelfHealRepairContext(
              driftReport.missingNotificationIds,
              driftReport.configDriftIds,
              driftReport.orphanTriggerIds,
              driftReport.legacySnoozeNotificationIds,
              cancelledNotificationIds.length,
              cleanedStaleSnoozes,
              snoozeNotificationUpdates.length
            ),
          });

          return {
            ...driftReport,
            repaired: true,
            cancelledNotificationIds,
            snoozeNotificationUpdates,
          };
        } catch (error) {
          log.error('Notification self-heal failed', error);
          void recordDiagnosticEvent({
            scope: 'self-heal',
            level: 'error',
            message: 'Notification self-heal failed',
          });
          throw error;
        }
      },

      updateSettings: (updates, options) => {
        const { userId } = get();
        const previousSettings = get().settings;
        // v1.7.1: her YEREL ayar degisikligi damgalanir. Bulut birlestirmesi
        // bu damgayi son-yazan-kazanir icin kullaniyor (bkz.
        // `mergeSettingsWithUndefined`); damga olmadan bir cihazdaki
        // degisiklik indirme yarisini kaybettiginde sessizce geri aliniyordu.
        const nextSettings = {
          ...previousSettings,
          ...updates,
          settingsUpdatedAt: new Date().toISOString(),
        };
        const wakeSleepChanged =
          updates.wakeUpTime !== undefined || updates.sleepTime !== undefined;
        const shouldReschedule =
          wakeSleepChanged || didReminderSchedulingSettingsChange(previousSettings, nextSettings);
        const skipReschedule = options?.skipReschedule === true;
        const skipSelfHeal = options?.skipSelfHeal === true || skipReschedule;
        const skipCloudSync = options?.skipCloudSync === true;

        set({ settings: nextSettings });

        if (wakeSleepChanged) {
          const { medicines } = get();
          medicines.forEach(medicine => {
            if (medicine.isActive) {
              get().regenerateReminderTimes(medicine.id);
            }
          });
        }

        if (shouldReschedule && !skipReschedule) {
          // ⚠️ v1.7.7 — YENIDEN PLANLAMA FIRTINALARI BIRLESTIRILDI.
          // Acilista bu isi UC bagimsiz yol tetikliyor (app_startup,
          // syncFromCloud, updateSettings/importData) ve her biri HER alarmi
          // iptal edip yeniden kuruyordu. Cihazda olculdu: 15 hatirlatma icin
          // TEK acilista 45 iptal + 45 kurulum. Iptal penceresi o anda CALAN
          // bir alarma denk gelirse doz hatirlatmasi sessizce dusuyor.
          // Ayrintili gerekce: utils/notifications/rescheduleCoalescer.ts.
          requestFullReschedule(async () => {
            await rescheduleActiveNotificationsFromState(get(), updates => {
              set(state => ({
                snoozes: mergeSnoozeNotificationRescheduleUpdates(state.snoozes, updates),
              }));
            });

            if (skipSelfHeal) return;

            const healResult = await get().runNotificationSelfHeal();
            if (healResult.repaired) {
              log.debug('Ayar degisikligi sonrasi self-heal tamamlandi', {
                missingCount: healResult.missingNotificationIds.length,
                configDriftCount: healResult.configDriftIds.length,
              });
            }
          }, 'settings-change');
        }

        if (userId && !skipCloudSync) {
          // v1.7.2: buluta YALNIZCA degisen alanlar yazilir (merge).
          // Eskiden `nextSettings` — yani TUM ayarlar — gonderiliyordu ve
          // `setDoc` dokumani komple eziyordu: bayat bir cihazda tek bir
          // ayar degistirmek, diger cihazin yeni degerlerini buluttan
          // SILIYORDU (bkz. syncSettingsToCloud uzerindeki senaryo).
          // ⚠️ v1.7.9 — CIHAZA OZEL AYARLAR BULUTA GONDERILMEZ.
          // Eskiden `updates` ne olursa olsun gidiyordu; PIN hash'i buluta
          // ve oradan DIGER CIHAZA yaziliyordu (telefonda PIN kuran
          // kullanicinin tableti de ayni PIN ile kilitleniyordu).
          // Gerekce: src/domain/settingsScope.ts dosya basi.
          const cloudSettingsPayload = stripDeviceLocalSettings(updates as Record<string, unknown>);
          if (Object.keys(cloudSettingsPayload).length > 0) {
            syncSettingsToCloud(userId, {
              ...cloudSettingsPayload,
              settingsUpdatedAt: nextSettings.settingsUpdatedAt,
            }).catch(err => log.error('Failed to sync settings to cloud', err));
          }
        }
      },

      // Alarm aktif et
      setAlarmActive: (medicine, reminderTime, scheduledTime) => {
        set({
          alarmState: {
            isActive: true,
            currentMedicine: medicine,
            currentReminderTime: reminderTime,
            scheduledTime,
          },
        });
      },

      // Alarmı kapat
      dismissAlarm: () => {
        // Titreşimi durdur - pil tüketimini önle
        stopAlarmVibration();

        set({
          alarmState: {
            isActive: false,
          },
        });
      },

      // ID ile ilaç getir — Sprint 26.3: pure helper'a delege edildi
      getMedicineById: id => findMedicineById(get().medicines, id),

      // İlaca ait zamanları getir
      // Sprint 27.3: pure helper'a delege edildi
      getReminderTimesForMedicine: medicineId => {
        return getReminderTimesForMedicinePure(get().reminderTimes, medicineId);
      },

      // Bugünkü hatırlatmaları getir
      getTodayReminders: () => {
        const { medicines, reminderTimes, medicineLogs } = get();
        return createDayReminderReader(medicines, reminderTimes, medicineLogs)(new Date());
      },

      // Uyum oranını hesapla
      // Sprint 21.2: pure helper'a delege edildi (calculateAdherenceRate)
      getAdherenceRate: (days = 7) => {
        const { medicineLogs, medicines, reminderTimes } = get();
        return calculateAdherenceRate(medicineLogs, medicines, reminderTimes, days);
      },

      // Sprint 21.2: pure helper'a delege edildi (calculateCurrentStreak)
      getCurrentStreak: () => {
        const { medicineLogs, medicines, reminderTimes } = get();
        return calculateCurrentStreak(medicineLogs, medicines, reminderTimes);
      },

      // Stok yönetimi fonksiyonları
      // Sprint 21.2: pure helper'a delege edildi (filterLowStockMedicines)
      getLowStockMedicines: () => {
        const { medicines } = get();
        return filterLowStockMedicines(medicines);
      },

      updateMedicineStock: (medicineId, newCount) => {
        const { userId } = get();
        // Sprint 23.3: pure helper'a delege edildi
        set(state => ({
          medicines: updateMedicineInList(state.medicines, medicineId, {
            stockCount: normalizeStockCount(newCount),
          }),
        }));

        if (userId) {
          scheduleBackgroundSync(() => get().syncToCloud());
        }
      },

      decrementStock: (medicineId, amount = 1) => {
        const { medicines, userId } = get();
        // Sprint 28.2: pure helper'a delege edildi
        const medicine = findMedicineById(medicines, medicineId);

        if (!medicine || !medicine.stockEnabled) return;

        const currentStock = medicine.stockCount ?? 0;
        const newStock = normalizeStockCount(currentStock - amount);

        set(state => ({
          medicines: updateMedicineInList(state.medicines, medicineId, { stockCount: newStock }),
        }));

        // Az kaldı uyarısı için log ve bildirim
        const threshold = medicine.stockThreshold ?? 5;
        if (newStock <= threshold) {
          log.warn('Stok az kaldi veya bitti!', {
            medicineName: medicine.name,
            remaining: newStock,
            threshold,
          });

          // Proaktif Notifee stok bildirimi
          try {
            import('@notifee/react-native')
              .then(async ({ default: notifee, AndroidImportance }) => {
                const channelId = await notifee.createChannel({
                  id: 'stock_alerts',
                  name: 'Stok ve Eczane Uyarıları',
                  importance: AndroidImportance.HIGH,
                });

                await notifee.displayNotification({
                  id: `stock_${medicine.id}`,
                  title: newStock === 0 ? '🚨 İlacınız Bitti!' : '📦 İlaç Stoğunuz Azalıyor!',
                  body: buildStockAlertBody(medicine.name, newStock, medicine.stockUnit),
                  android: {
                    channelId,
                    smallIcon: 'ic_launcher',
                    pressAction: {
                      id: 'default',
                    },
                  },
                });
              })
              .catch(() => {});
          } catch (_) {
            /* yutulan hata: bu adim best-effort, basarisizligi akisi bozmamali */
          }
        }

        if (userId) {
          scheduleBackgroundSync(() => get().syncToCloud());
        }
      },

      // Bir sonraki uygun rengi getir
      getNextAvailableColor: () => {
        const { medicines } = get();
        const usedColors = medicines.filter(m => m.isActive).map(m => m.color);

        const unusedColor = MEDICINE_COLORS.find((color: string) => !usedColors.includes(color));
        if (unusedColor) {
          return unusedColor;
        }

        const colorCounts = new Map<string, number>();
        MEDICINE_COLORS.forEach((color: string) => colorCounts.set(color, 0));
        usedColors.forEach(color => {
          colorCounts.set(color, (colorCounts.get(color) ?? 0) + 1);
        });

        let minCount = Infinity;
        let leastUsedColor: string = MEDICINE_COLORS[0];
        colorCounts.forEach((count, color) => {
          if (count < minCount) {
            minCount = count;
            leastUsedColor = color;
          }
        });
        return leastUsedColor;
      },

      clearAllData: async (options?: { deleteFromCloud?: boolean }) => {
        const { userId, medicines } = get();
        const shouldDeleteFromCloud = options?.deleteFromCloud ?? false;

        log.info('Tum veriler temizleniyor', {
          medicineCount: medicines.length,
          shouldDeleteFromCloud,
        });

        try {
          // 1. Önce TÜM bildirimleri iptal et (UCES: Zero-tolerance for orphaned alarms)
          await cancelAllNotifications();
          stopAlarmVibration();
          log.debug('Tum bildirimler iptal edildi');

          // 2. Her ilacın bildirimlerini ayrı ayrı iptal et (double safety)
          for (const medicine of medicines) {
            try {
              await cancelMedicineNotifications(medicine.id);
            } catch (e) {
              log.warn(`Bildirim iptali hatasi: ${medicine.id}`, e);
            }
          }
          log.debug('Tum ilac bildirimleri iptal edildi');

          // 3. Cloud'dan da sil (isteğe bağlı)
          if (shouldDeleteFromCloud && userId) {
            log.info('Tum veriler cloud dan da siliniyor', { userId });
            await deleteAllUserData(userId);
          }

          // 4a. Kullaniciya ozel DIGER saglik verisi BELLEKTEN de temizlenir.
          // AsyncStorage anahtarlarini silmek yetmez: store'lar bellekte (ve
          // acik ekranlarda) durur, bir sonraki yazimda persist eski veriyi
          // diske geri yazar. A'dan cikip B ile girildiginde A'nin tibbi
          // kimligi / vitalleri / bekleyen doz kayitlari B altinda gorunur ya
          // da teslim edilirdi. Bellek sifirlamasi, anahtar silmeden ONCE
          // yapilir ki persist'in sifirlama yazimi silmeyle ezilsin.
          useMedicalIdStore.getState().clearMedicalId();
          useSymptomStore.getState().clearAllLogs();
          await clearOutbox();
          // Rıza kişiye aittir: hesap değişince ya da her şey silinince yeniden sorulur.
          await resetConsents();

          // 4. AsyncStorage'ı temizle (persist middleware için kritik)
          // Sprint 24.2: pure helper'a delege edildi
          await AsyncStorage.multiRemove([...getMedicineStoreStorageKeysForRemoval()]);
          log.debug('AsyncStorage temizlendi');

          // 5. Local state'i temizle — Sprint 26.1: pure helper'a delege edildi
          set({
            ...buildEmptyMedicineStoreState(DEFAULT_ALARM_STATE, DEFAULT_USER_SETTINGS),
            // v1.7.8: silme kayitlari da sifirlanir. Tum veri silindiginde
            // eski tombstone'lari tutmanin anlami yok; yeni eklenen kayitlar
            // yeni id ve yeni `updatedAt` tasidigi icin zaten etkilenmezdi,
            // ama bos baslamak daha temiz.
            deletions: EMPTY_DELETIONS,
            doseSnoozeCounts: {},
            undoableDoses: [],
          });

          log.info('Tum veriler basariyla temizlendi');
        } catch (error) {
          log.error('clearAllData hatasi', error);
          throw error; // Re-throw to let caller handle
        }
      },

      // Veri import et (buluttan gelen veriler / yedekten geri yukleme)
      importData: (data: SyncData): boolean => {
        // `deletions` semada yok (strict); dogrulamadan ONCE ayrilir.
        const { deletions: importedDeletions, ...syncData } = data;
        const validationResult = validateSyncData(syncData);

        if (!validationResult.success) {
          log.error('ImportData validation failed', new Error(validationResult.error.message));
          return false;
        }

        const validatedData = validationResult.data;
        const previous = get();
        const nowMs = Date.now();
        const now = new Date(nowMs).toISOString();
        const incoming = normalizeDeletions(importedDeletions);

        // GERI YUKLEME = TAM DEGISTIRME (v2.5.1). Yedekteki kayitlar, hangi
        // tombstone'a (yerel ya da yedegin tasidigi) sahip olurlarsa olsunlar
        // ASILIR; yani yedegin silme kaydi, yedegin KENDI kayitlarini silemez.
        // Silme kayitlari yalnizca yedekte OLMAYAN kayitlari etkiler.
        // (Eski v1.7.8 yorumu "import edilen silme kaydi uygulanir" diyordu;
        // tombstone'lar hala birlestirilir, ama yedekteki kayit onlari asar.)
        let medicineDeletions = mergeDeletionRegistries(
          previous.deletions.medicines,
          incoming.medicines
        );
        let reminderDeletions = mergeDeletionRegistries(
          previous.deletions.reminderTimes,
          incoming.reminderTimes
        );

        // Import = DEGISTIRME: iceri alinan veride olmayan yerel kayitlar
        // kalkar. Tombstone'suz birakilirlarsa bir sonraki `syncFromCloud`
        // (birlesim) bulut kopyasini geri getirir ve eski ilaclar alarmlariyla
        // donerdi.
        const importedMedicineIds = new Set(validatedData.medicines.map(m => m.id));
        const importedReminderIds = new Set(validatedData.reminderTimes.map(rt => rt.id));
        const removedMedicines = previous.medicines.filter(m => !importedMedicineIds.has(m.id));
        const removedReminderTimes = previous.reminderTimes.filter(
          rt => !importedReminderIds.has(rt.id)
        );
        medicineDeletions = recordDeletions(
          medicineDeletions,
          removedMedicines.map(m => m.id),
          now,
          Object.fromEntries(removedMedicines.map(m => [m.id, m.updatedAt]))
        );
        reminderDeletions = recordDeletions(
          reminderDeletions,
          removedReminderTimes.map(rt => rt.id),
          now,
          Object.fromEntries(removedReminderTimes.map(rt => [rt.id, rt.updatedAt]))
        );

        // Geri yuklenen TUM kayitlar max(simdi, tombstone+1ms) damgasi alir.
        // Yedegin eski `updatedAt`i korunsaydi: (a) bulutta daha yeni bir surum
        // varsa sonraki `syncFromCloud` geri yuklenen surumu ezer, (b) eski
        // bir tombstone'dan eski kayit senkronda yeniden silinirdi.
        const medicines = validatedData.medicines.map(m => ({
          ...m,
          updatedAt: resurrectionStamp(medicineDeletions[m.id], nowMs),
        }));
        const reminderTimes = validatedData.reminderTimes.map(rt => ({
          ...rt,
          updatedAt: resurrectionStamp(reminderDeletions[rt.id], nowMs),
        }));

        // Sprint 26.2: pure helper'a delege edildi
        set({
          ...buildValidatedSyncState({
            medicines,
            reminderTimes,
            // Bakici kayitlarinda `reminderTimeId` bilerek YOK (sema uydurmaz);
            // tip hala `string` istedigi icin burada daraltilir.
            medicineLogs: validatedData.medicineLogs as MedicineLog[],
            // Sema bilmedigi (yerel-ozel) ayar alanlari dogrulayicida ATILIR;
            // mevcut ayarlarin uzerine birlestirilir ki kaybolmasinlar.
            // `settingsUpdatedAt: now`: kullanici geri yuklemeyi BILEREK yapti;
            // yedegin (bayat) damgasi korunursa sonraki bulut birlestirmesinde
            // (son-yazan-kazanir) geri yuklenen ayarlar buluttaki eski ayarlara yenilir.
            // Yedekteki kilit ayarlari baska bir cihazin olabilir: YOK SAYILIR.
            settings: {
              ...previous.settings,
              ...stripDeviceLocalSettings(validatedData.settings),
              settingsUpdatedAt: now,
            } as UserSettings,
          }),
          deletions: {
            medicines: pruneDeletions(medicineDeletions),
            reminderTimes: pruneDeletions(reminderDeletions),
          },
        });

        // v1.7.7 — firtina birlestirildi (bkz. rescheduleCoalescer.ts).
        requestFullReschedule(async () => {
          await rescheduleActiveNotificationsFromState(get(), updates => {
            set(state => ({
              snoozes: mergeSnoozeNotificationRescheduleUpdates(state.snoozes, updates),
            }));
          });
        }, 'import-data');

        // Geri yuklenen veri buluta da yazilmali: aksi halde bulut eski
        // surumde kalir ve sonraki senkron yedegi geri alir.
        if (get().userId) {
          scheduleBackgroundSync(() => get().syncToCloud());
        }

        return true;
      },

      restoreFromBackup: async (data: SyncData): Promise<boolean> => {
        // Gecersiz yedekte alarmlara DOKUNMA: iptal geri alinamaz.
        const { deletions: _deletions, ...syncData } = data;
        if (!validateSyncData(syncData).success) {
          log.error('Yedek dogrulamasi basarisiz, geri yukleme iptal edildi');
          return false;
        }

        // Iptal, durum DEGISMEDEN once bitmeli: `cancelMedicineNotifications`
        // eski ilacin doz saatlerini store'dan da okuyor.
        const { medicines, snoozes } = get();
        await Promise.allSettled([
          ...medicines.map(medicine => cancelMedicineNotifications(medicine.id)),
          ...snoozes
            .filter(snooze => snooze.notificationId)
            .map(snooze =>
              cancelNotification(snooze.notificationId, {
                medicineId: snooze.medicineId,
                reminderTimeId: snooze.reminderTimeId,
              })
            ),
        ]);
        stopAlarmVibration();

        if (!get().importData(data)) return false;

        // Eski ertelemeler artik var olmayan doz/ilaclara aittir.
        set({ snoozes: [], doseSnoozeCounts: {} });
        return true;
      },
    }),
    {
      name: STORAGE_KEYS.MEDICINE_STORAGE,
      version: SETTINGS_STORAGE_VERSION,
      migrate: (persistedState, version) => migrateMedicineStoreState(persistedState, version),
      storage: createJSONStorage(() => AsyncStorage),
      partialize: state => ({
        medicines: state.medicines,
        reminderTimes: state.reminderTimes,
        medicineLogs: state.medicineLogs,
        snoozes: state.snoozes,
        doseSnoozeCounts: state.doseSnoozeCounts,
        settings: state.settings,
        lastSyncAt: state.lastSyncAt,
        userId: state.userId,
        // v1.7.8: silme kayitlari KALICI olmali; aksi halde uygulama yeniden
        // baslayinca silinen kayit buluttan geri gelir.
        deletions: state.deletions,
      }),
      onRehydrateStorage: () => {
        log.debug('Hydration başlıyor...');
        return (state, error) => {
          if (error) {
            log.error('Hydration hatası', error);
          } else {
            log.debug('Hydration tamamlandı', {
              medicineCount: state?.medicines?.length ?? 0,
              reminderCount: state?.reminderTimes?.length ?? 0,
              logCount: state?.medicineLogs?.length ?? 0,
            });
          }
        };
      },
    }
  )
);

// Native "10 Dk Ertele" dugmesi, uygulama kapaliyken de erteleme sinirini bilsin.
mirrorSnoozeRights(useMedicineStore);

/**
 * Persist edilmis state diskten yuklenene kadar bekler (en fazla `timeoutMs`).
 *
 * AsyncStorage hidrasyonu ASENKRON: acilista `userId` ilk anlarda `null`
 * gorunur. Hesap siniri karari (bkz. domain/sessionBoundary.ts) hidrasyondan
 * ONCE verilirse diskteki onceki hesap fark edilmez. Zaman asimi, bozuk bir
 * depolamanin girisi sonsuza kadar bloklamasini onler.
 */
export function waitForMedicineStoreHydration(timeoutMs = 3000): Promise<void> {
  if (useMedicineStore.persist.hasHydrated()) return Promise.resolve();
  return new Promise<void>(resolve => {
    const timer = setTimeout(() => {
      unsubscribe();
      resolve();
    }, timeoutMs);
    const unsubscribe = useMedicineStore.persist.onFinishHydration(() => {
      clearTimeout(timer);
      unsubscribe();
      resolve();
    });
  });
}
