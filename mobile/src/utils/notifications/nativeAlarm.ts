/**
 * `AlarmModule` (native) için TEK KÖPRÜ.
 *
 * Neden bir köprü: React Native'in Android bridge'i argüman sayısını KATI
 * doğrular. `AlarmModule` metodlarına v1.7.1'de `alarmKind` parametresi
 * eklendi; çağrılar kodun içine dağılmış olsaydı bir tanesini güncellemeyi
 * atlamak çalışma zamanında "Got 3 arguments, expected 4" hatası verirdi.
 * Artık native imza tek yerden besleniyor.
 *
 * ── Neden `alarmKind` gerekti ─────────────────────────────────────────────
 * `AlarmModule` requestCode'u `(medicineId, reminderTimeId)` çiftinin
 * hash'inden türetiyor. Erteleme (snooze) alarmı da AYNI çifti kullandığı için
 * `PendingIntent.getBroadcast` mevcut PendingIntent'i DEĞİŞTİRİYORDU:
 *
 *   - 5 dakikalık bir erteleme kurmak, aynı hatırlatmanın bir sonraki günkü
 *     native alarmını SİLİYORDU (bildirim kalıyor, kilit ekranı uyandırması
 *     kayboluyordu).
 *   - `cancelNativeAlarm` hangisini iptal ettiğini ayırt edemiyordu.
 *   - `cancel.ts` snooze kimliklerini native iptal yoluna hiç sokmuyordu →
 *     iptal edilen bir erteleme arkasında ARMED bir native alarm bırakıyordu
 *     (hayalet tam ekran alarm).
 *
 * Kotlin tarafı `kind`i requestCode'a tuz olarak katıyor
 * (`AlarmReceiver.buildNotificationId`), böylece ana alarm ile erteleme
 * birbirinden bağımsız PendingIntent/bildirim uzaylarında yaşıyor.
 * Ana alarm için üretilen değer eskisiyle AYNI kalır (geriye dönük uyum).
 */

import { createScopedLogger } from '../logger';
import type { AlarmNotificationTarget } from './ids';

const log = createScopedLogger('NativeAlarm');

/** Kotlin `AlarmReceiver.KIND_MAIN` / `KIND_SNOOZE` ile AYNI olmalı. */
export const ALARM_KIND_MAIN = 'main';
export const ALARM_KIND_SNOOZE = 'snooze';

/**
 * Yedek alarm yuvalari — ana alarmdan SONRAKI calmalar (bkz. backupAlarms.ts).
 * Kotlin karsiligi: `AlarmReceiver.BACKUP_KINDS`. Ikisi AYNI olmali; Kotlin
 * tanimadigi turu ANA alarm sayar ve ana alarmin ustune yazar.
 */
export const ALARM_KIND_BACKUPS = ['backup1', 'backup2', 'backup3'] as const;

export type NativeAlarmKind =
  | typeof ALARM_KIND_MAIN
  | typeof ALARM_KIND_SNOOZE
  | (typeof ALARM_KIND_BACKUPS)[number];

export interface MedicineAlarmDetails {
  medicineName?: string;
  dosage?: string;
  soundName?: string;
}

export interface AlarmPermissionsStatus {
  canScheduleExactAlarms: boolean;
  canUseFullScreenIntent: boolean;
  isIgnoringBatteryOptimizations: boolean;
  areNotificationsEnabled: boolean;
  isAlarmServiceRunning: boolean;
}

interface AlarmModuleShape {
  isDeviceLocked?: () => Promise<boolean>;
  scheduleNativeAlarm?: (
    triggerAtMs: number,
    medicineId: string,
    reminderTimeId: string,
    alarmKind: NativeAlarmKind
  ) => Promise<boolean>;
  scheduleNativeAlarmWithDetails?: (
    triggerAtMs: number,
    medicineId: string,
    reminderTimeId: string,
    alarmKind: NativeAlarmKind,
    medicineName: string | null,
    dosage: string | null,
    soundName: string | null
  ) => Promise<boolean>;
  stopNativeAlarm?: () => Promise<boolean>;
  isAlarmServiceRunning?: () => Promise<boolean>;
  triggerTestAlarm?: (delaySeconds: number) => Promise<boolean>;
  checkAllAlarmPermissions?: () => Promise<AlarmPermissionsStatus>;
  cancelNativeAlarm?: (
    medicineId: string,
    reminderTimeId: string,
    alarmKind: NativeAlarmKind
  ) => Promise<boolean>;
  cancelAlarmNotification?: (
    medicineId: string,
    reminderTimeId: string,
    alarmKind: NativeAlarmKind
  ) => Promise<boolean>;
  getDirectBootAlarmCount?: () => Promise<number>;
  getAlarmStreamVolume?: () => Promise<StreamVolumeInfo | null>;
  ensureSafeAlarmVolume?: (minRatio: number) => Promise<VolumeAdjustmentResult | null>;
  restoreAlarmVolume?: () => Promise<boolean>;
  cancelAllNativeAlarms?: () => Promise<boolean>;
  clearAllDirectBootAlarms?: () => Promise<number>;
  canUseFullScreenIntent?: () => Promise<boolean>;
  openFullScreenIntentSettings?: () => Promise<boolean>;
}

export interface StreamVolumeInfo {
  currentVolume: number;
  maxVolume: number;
  volumePercent: number;
  isMuted: boolean;
}

export interface VolumeAdjustmentResult {
  previousVolume: number;
  currentVolume: number;
  maxVolume: number;
  wasAdjusted: boolean;
}

/**
 * LAZY REQUIRE bilinçli: bu modül notifee/alarm zincirinden import ediliyor ve
 * `NativeModules` erişimi modül yüklenirken test ortamında patlıyor.
 */
function getAlarmModule(): AlarmModuleShape | undefined {
  try {
    const { NativeModules } = require('react-native');
    return NativeModules?.AlarmModule as AlarmModuleShape | undefined;
  } catch (error) {
    log.debug('AlarmModule okunamadi', { error: String(error) });
    return undefined;
  }
}

/** Kullanicinin ayarlardan sectigi alarm melodisi (lazy require: dairesel bagimlilik). */
function readSelectedAlarmSound(): string | null {
  try {
    const storeModule = require('../../stores/medicineStore') as {
      useMedicineStore: { getState: () => { settings?: { alarmSound?: string } } };
    };
    return storeModule.useMedicineStore.getState().settings?.alarmSound ?? null;
  } catch (_error) {
    return null;
  }
}

/** AlarmManager üzerinden kilit ekranını uyandıran native alarm kur. */
export async function scheduleNativeAlarm(
  triggerAtMs: number,
  target: AlarmNotificationTarget,
  kind: NativeAlarmKind = ALARM_KIND_MAIN,
  details?: MedicineAlarmDetails
): Promise<boolean> {
  const alarmModule = getAlarmModule();
  if (!alarmModule) return false;

  try {
    if (alarmModule.scheduleNativeAlarmWithDetails && details) {
      await alarmModule.scheduleNativeAlarmWithDetails(
        triggerAtMs,
        target.medicineId,
        target.reminderTimeId,
        kind,
        details.medicineName ?? null,
        details.dosage ?? null,
        // Cagiran ses adini gecmediyse kullanicinin SECTIGI melodi kullanilir;
        // `null` gitmesi native servisin varsayilan sesi calmasi demekti.
        details.soundName ?? readSelectedAlarmSound()
      );
    } else if (alarmModule.scheduleNativeAlarm) {
      await alarmModule.scheduleNativeAlarm(
        triggerAtMs,
        target.medicineId,
        target.reminderTimeId,
        kind
      );
    } else {
      return false;
    }
    log.debug('Native alarm kuruldu', { ...target, kind, details });
    return true;
  } catch (error) {
    log.debug('Native alarm kurulamadi', { ...target, kind, error: String(error) });
    return false;
  }
}

/** AlarmManager'daki alarmı iptal et. */
export async function cancelNativeAlarm(
  target: AlarmNotificationTarget,
  kind: NativeAlarmKind = ALARM_KIND_MAIN
): Promise<boolean> {
  const alarmModule = getAlarmModule();
  if (!alarmModule?.cancelNativeAlarm) return false;

  try {
    await alarmModule.cancelNativeAlarm(target.medicineId, target.reminderTimeId, kind);
    return true;
  } catch (error) {
    log.debug('Native alarm iptal edilemedi', { ...target, kind, error: String(error) });
    return false;
  }
}

/**
 * `AlarmReceiver`ın attığı tam ekran taşıyıcı bildirimi iptal et.
 * Integer id ile atıldığı için notifee onu görmez.
 */
export async function cancelNativeAlarmNotification(
  target: AlarmNotificationTarget,
  kind: NativeAlarmKind = ALARM_KIND_MAIN
): Promise<boolean> {
  const alarmModule = getAlarmModule();
  if (!alarmModule?.cancelAlarmNotification) return false;

  try {
    await alarmModule.cancelAlarmNotification(target.medicineId, target.reminderTimeId, kind);
    return true;
  } catch (error) {
    log.debug('Native alarm bildirimi iptal edilemedi', {
      ...target,
      kind,
      error: String(error),
    });
    return false;
  }
}

/** Bir alarma bağlı TÜM native kaynakları iptal et (alarm + taşıyıcı bildirim). */
export async function cancelNativeAlarmResources(
  target: AlarmNotificationTarget,
  kind: NativeAlarmKind = ALARM_KIND_MAIN
): Promise<void> {
  await cancelNativeAlarm(target, kind);
  await cancelNativeAlarmNotification(target, kind);
}

/** Direct Boot DE storage alanındaki kayıtlı alarm sayısını döner (v1.9.3). */
export async function getDirectBootAlarmCount(): Promise<number> {
  const alarmModule = getAlarmModule();
  if (!alarmModule?.getDirectBootAlarmCount) return 0;
  try {
    return await alarmModule.getDirectBootAlarmCount();
  } catch (error) {
    log.debug('DirectBoot alarm sayısı okunamadı', { error: String(error) });
    return 0;
  }
}

/** STREAM_ALARM ses seviyesi bilgilerini döner (v1.9.3). */
export async function getAlarmStreamVolume(): Promise<StreamVolumeInfo | null> {
  const alarmModule = getAlarmModule();
  if (!alarmModule?.getAlarmStreamVolume) return null;
  try {
    return await alarmModule.getAlarmStreamVolume();
  } catch (error) {
    log.debug('STREAM_ALARM seviyesi okunamadı', { error: String(error) });
    return null;
  }
}

/**
 * Telefon su an kilitli mi? Native modul yoksa (eski surum, test) `false`
 * doner: kilit durumu bilinemiyorsa ekran eskisi gibi davranir.
 */
export async function isDeviceLocked(): Promise<boolean> {
  const alarmModule = getAlarmModule();
  if (!alarmModule?.isDeviceLocked) return false;
  try {
    return (await alarmModule.isDeviceLocked()) === true;
  } catch (error) {
    log.debug('isDeviceLocked başarısız', { error: String(error) });
    return false;
  }
}

/** Hayati ilaçlar için STREAM_ALARM ses seviyesini en az minRatio (varsayılan %70) seviyesine çeker (v1.9.3). */
export async function ensureSafeAlarmVolume(
  minRatio: number = 0.7
): Promise<VolumeAdjustmentResult | null> {
  const alarmModule = getAlarmModule();
  if (!alarmModule?.ensureSafeAlarmVolume) return null;
  try {
    return await alarmModule.ensureSafeAlarmVolume(minRatio);
  } catch (error) {
    log.debug('ensureSafeAlarmVolume başarısız', { error: String(error) });
    return null;
  }
}

/** Alarm sonlandığında veya ertelendiğinde daha önce yükseltilen ses seviyesini eski haline döndürür (v1.9.4). */
export async function restoreAlarmVolume(): Promise<boolean> {
  const alarmModule = getAlarmModule();
  if (!alarmModule?.restoreAlarmVolume) return false;
  try {
    return await alarmModule.restoreAlarmVolume();
  } catch (error) {
    log.debug('restoreAlarmVolume başarısız', { error: String(error) });
    return false;
  }
}

/** Tüm native alarmları iptal eder ve DirectBoot aynasını temizler (v2.0.1). */
export async function cancelAllNativeAlarms(): Promise<boolean> {
  const alarmModule = getAlarmModule();
  if (!alarmModule?.cancelAllNativeAlarms) return false;
  try {
    return await alarmModule.cancelAllNativeAlarms();
  } catch (error) {
    log.debug('cancelAllNativeAlarms başarısız', { error: String(error) });
    return false;
  }
}

/** Direct Boot DE SharedPreferences alanındaki tüm kayıtları temizler (v2.0.1). */
export async function clearAllDirectBootAlarms(): Promise<number> {
  const alarmModule = getAlarmModule();
  if (!alarmModule?.clearAllDirectBootAlarms) return 0;
  try {
    return await alarmModule.clearAllDirectBootAlarms();
  } catch (error) {
    log.debug('clearAllDirectBootAlarms başarısız', { error: String(error) });
    return 0;
  }
}

/** Android 14+ Tam Ekran Bildirim (FullScreenIntent) iznini sorgular (v2.0.1). */
export async function canUseFullScreenIntent(): Promise<boolean> {
  const alarmModule = getAlarmModule();
  if (!alarmModule?.canUseFullScreenIntent) return true;
  try {
    return await alarmModule.canUseFullScreenIntent();
  } catch (error) {
    log.debug('canUseFullScreenIntent başarısız', { error: String(error) });
    return true;
  }
}

/** Android 14+ Tam Ekran Bildirim İzinleri Ayar Ekranını Açar (v2.0.1). */
export async function openFullScreenIntentSettings(): Promise<boolean> {
  const alarmModule = getAlarmModule();
  if (!alarmModule?.openFullScreenIntentSettings) return false;
  try {
    return await alarmModule.openFullScreenIntentSettings();
  } catch (error) {
    log.debug('openFullScreenIntentSettings başarısız', { error: String(error) });
    return false;
  }
}

/** DEMİR KUBBE: Native Foreground Alarm Ses Servisini Güvenle Kapatır */
export async function stopNativeAlarm(): Promise<boolean> {
  const alarmModule = getAlarmModule();
  if (!alarmModule?.stopNativeAlarm) return false;
  try {
    return await alarmModule.stopNativeAlarm();
  } catch (error) {
    log.debug('stopNativeAlarm başarısız', { error: String(error) });
    return false;
  }
}

/** Native AlarmAudioService çalışıyor mu kontrol eder */
export async function isAlarmServiceRunning(): Promise<boolean> {
  const alarmModule = getAlarmModule();
  if (!alarmModule?.isAlarmServiceRunning) return false;
  try {
    return await alarmModule.isAlarmServiceRunning();
  } catch (error) {
    log.debug('isAlarmServiceRunning başarısız', { error: String(error) });
    return false;
  }
}

/** Kullanıcının canlı alarm testini başlatır (Örn: 5 saniye sonra) */
export async function triggerTestAlarm(delaySeconds: number = 5): Promise<boolean> {
  const alarmModule = getAlarmModule();
  if (!alarmModule?.triggerTestAlarm) return false;
  try {
    return await alarmModule.triggerTestAlarm(delaySeconds);
  } catch (error) {
    log.debug('triggerTestAlarm başarısız', { error: String(error) });
    return false;
  }
}

/** Tüm alarm ve bildirim izinlerinin durumunu sorgular */
export async function checkAllAlarmPermissions(): Promise<AlarmPermissionsStatus | null> {
  const alarmModule = getAlarmModule();
  if (!alarmModule?.checkAllAlarmPermissions) return null;
  try {
    return await alarmModule.checkAllAlarmPermissions();
  } catch (error) {
    log.debug('checkAllAlarmPermissions başarısız', { error: String(error) });
    return null;
  }
}

