/**
 * Notifications — continuity module ("alarm zinciri").
 *
 * ⚠️ NEDEN VAR
 * ══════════════════════════════════════════════════════════════════════════
 * Ana doz alarmi TEK ATIMLIKTIR: `scheduleMedicineNotification` yalnizca bir
 * SONRAKI calmayi kurar (notifee TIMESTAMP + native `setAlarmClock`, tekrar
 * yok). Yani bir alarm caldiktan sonra ertesi gunun alarmini BIRINin kurmasi
 * gerekir. Eskiden bunu yalnizca su yollar yapiyordu:
 *
 *   - AlarmScreen'de "Simdi Al" / "Atla"
 *   - soguk acilis (`reRegisterAllAlarms('app_startup')`)
 *   - boot / saat degisimi / uygulama guncellemesi
 *   - ayar degisimi ve bulut senkronu
 *
 * Su yollar ise KURMUYORDU ve zincir sessizce kopuyordu:
 *
 *   - bildirimdeki "Aldim" dugmesi (on plan ve arka plan)
 *   - 3 dakika yanitsiz kalan alarmin `missed` yazilmasi
 *   - bildirimin kaydirilarak kapatilmasi
 *   - uygulamanin arka plandan on plana gelmesi (soguk acilis degil)
 *
 * Sonuc: uygulamayi hic kapatmayan ya da dozlarini hep bildirimden yanitlayan
 * bir hasta, ilk gunden sonra bir daha hatirlatma almiyordu.
 *
 * ── Bu modul ne yapar ────────────────────────────────────────────────────
 * `ensureUpcomingAlarms` YIKICI OLMAYAN bir onarimdir: yalnizca bekleyen
 * tetikleyicisi OLMAYAN hatirlatmalari kurar. Zaten kurulu olana ve o anda
 * ekranda CALAN alarma dokunmaz (bkz. `rescheduleCoalescer.ts` — tam yeniden
 * planlama calan alarmi dusurebiliyordu). Bu yuzden her doz cozumlemesinden
 * sonra ve her on plana geliste guvenle cagrilabilir.
 */

import notifee from '@notifee/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createScopedLogger } from '../logger';
import { STORAGE_KEYS } from '../../constants';
import { getLocalDateKey, isLogOnLocalDate, parseScheduledTime } from '../../domain/doseLog';
import { getAlarmNotificationId, isBackupAlarmFor, isBackupAlarmNotificationId } from './ids';
import { scheduleBackupAlarms, scheduleMedicineNotification } from './schedule';
import type { Medicine, MedicineLog, ReminderTime, UserSettings } from '../../types';

const log = createScopedLogger('NotificationContinuity');

/** `ensureUpcomingAlarms` icin gereken en kucuk durum kesiti. */
export interface AlarmContinuityState {
  medicines: Medicine[];
  reminderTimes: ReminderTime[];
  medicineLogs?: MedicineLog[];
  settings?: UserSettings;
}

/** Bir dozu "bugun icin kapanmis" sayan durumlar. `pending` kapatmaz. */
const CLOSED_STATUSES: ReadonlyArray<MedicineLog['status']> = ['taken', 'skipped', 'missed'];

/**
 * Cozumlenen doz BUGUNE (yerel gun) mi ait?
 *
 * Bugunun dozu cozumlendiyse sonraki calma tanim geregi YARINDIR — saat henuz
 * gecmemis olsa bile ("Erken Al"). Gecmis bir gunun dozu sonradan
 * isaretlendiyse (takvim seridinden) bugunun dozu hala bekliyor olabilir;
 * o durumda yarina ATLANMAZ.
 */
export function shouldForceNextDay(
  resolvedScheduledTime: string | null | undefined,
  now: Date = new Date()
): boolean {
  const when = parseScheduledTime(resolvedScheduledTime);
  if (!when) return false;
  return getLocalDateKey(when) === getLocalDateKey(now);
}

/** Bu hatirlatmanin BUGUNKU dozu kapanmis mi (alindi / atlandi / kacirildi)? */
export function isTodaysDoseClosed(
  logs: ReadonlyArray<Pick<MedicineLog, 'reminderTimeId' | 'scheduledTime' | 'status'>> | undefined,
  reminderTimeId: string,
  now: Date = new Date()
): boolean {
  const today = getLocalDateKey(now);
  return (logs || []).some(
    entry =>
      entry.reminderTimeId === reminderTimeId &&
      CLOSED_STATUSES.includes(entry.status) &&
      isLogOnLocalDate(entry, today)
  );
}

/**
 * Gosterilen bir alarm bildirimi ne kadar sure "hala caliyor" sayilir.
 *
 * Tam ekran alarm bildirimi `ongoing` atilir ve kullanici dokunmazsa bildirim
 * cubugunda SURESIZ kalir. Onu sonsuza dek "caliyor" saymak, yanitlanmayan bir
 * dozun ertesi gunku alarmi kalici olarak engellemesi demek olurdu — yani
 * onarmaya calistigimiz zincir kopmasinin ta kendisi.
 *
 * 60 dakika, `missedReminders.ts` icindeki varsayilan tolerans ile AYNI: bu
 * sureden sonra doz zaten `missed` olarak kaydediliyor. Alarm ekraninin kendi
 * calma penceresi (3 dk x erteleme haklari) bunun icinde kalir.
 */
export const RINGING_WINDOW_MS = 60 * 60 * 1000;

/** Bekleyen (henuz calmamis) tetikleyici kimlikleri. Okunamazsa `null`. */
async function readPendingTriggerIds(): Promise<Set<string> | null> {
  try {
    const raw = await notifee.getTriggerNotificationIds();
    return new Set((Array.isArray(raw) ? raw : []).filter(id => typeof id === 'string'));
  } catch (error) {
    log.warn('Bekleyen tetikleyiciler okunamadi', { error: String(error) });
    return null;
  }
}

/**
 * Su an GERCEKTEN calan (yakin zamanda teslim edilmis) bildirim kimlikleri.
 * Planlanan zamani okunamayan bildirim temkinli davranilarak "caliyor" sayilir.
 */
async function readRingingNotificationIds(now: Date): Promise<Set<string>> {
  const ringing = new Set<string>();
  try {
    const displayed = await notifee.getDisplayedNotifications();
    for (const item of Array.isArray(displayed) ? displayed : []) {
      const id = item?.notification?.id ?? item?.id;
      if (typeof id !== 'string') continue;
      const scheduledAt = parseScheduledTime(
        item?.notification?.data?.scheduledTime as string | undefined
      );
      if (!scheduledAt || now.getTime() - scheduledAt.getTime() < RINGING_WINDOW_MS) {
        ringing.add(id);
        // Calan bir YEDEK alarm da o hatirlatmanin "calan alarmi"dir: ana
        // alarmi yeniden kurmak yedegi iptal eder (bkz. cancel.ts).
        const data = item?.notification?.data;
        if (
          isBackupAlarmNotificationId(id) &&
          typeof data?.medicineId === 'string' &&
          typeof data?.reminderTimeId === 'string'
        ) {
          ringing.add(getAlarmNotificationId(data.medicineId, data.reminderTimeId));
        }
      }
    }
  } catch (error) {
    log.warn('Gosterilen bildirimler okunamadi', { error: String(error) });
  }
  return ringing;
}

/** Bekleyen bir tetikleyicinin calacagi an. Okunamazsa `null`. */
async function readPendingTriggerDate(notificationId: string): Promise<Date | null> {
  try {
    const pending = await notifee.getTriggerNotifications();
    for (const item of Array.isArray(pending) ? pending : []) {
      if (item?.notification?.id !== notificationId) continue;
      const timestamp = (item?.trigger as { timestamp?: unknown } | undefined)?.timestamp;
      return typeof timestamp === 'number' && Number.isFinite(timestamp)
        ? new Date(timestamp)
        : null;
    }
  } catch (error) {
    log.warn('Tetikleyici zamani okunamadi', { error: String(error) });
  }
  return null;
}

/**
 * Bekleyen tetikleyicisi olmayan her etkin hatirlatma icin bir SONRAKI calmayi
 * kurar. Kurulan alarm sayisini dondurur.
 *
 * - Zaten bekleyen tetikleyicisi olan hatirlatmaya DOKUNMAZ.
 * - O anda CALAN alarma (son `RINGING_WINDOW_MS` icinde teslim edilmis)
 *   DOKUNMAZ: o doz cozumlendiginde ya da bildirimi kapatildiginda bu
 *   fonksiyon yeniden cagrilir. Daha eski, yanitlanmamis bir bildirim ise
 *   engel sayilmaz; sonraki calma kurulur (kurulum eski bildirimi kaldirir,
 *   o doz zaten `missed` olarak kaydedilmistir).
 * - Ana alarmi bekleyen ama HIC yedegi kalmamis hatirlatmanin yedeklerini
 *   tamamlar (eski surumden gelen kurulum ya da yedeklerin tukenmesi).
 * - Bekleyen tetikleyiciler OKUNAMAZSA hicbir sey yapmaz. Kor bir sekilde
 *   kurmak, `scheduleMedicineNotification`'in ilk adimi iptal oldugu icin,
 *   calan bir alarmi dusurebilir.
 */
export async function ensureUpcomingAlarms(
  state: AlarmContinuityState,
  reason: string,
  now: Date = new Date()
): Promise<number> {
  const medicines = state.medicines || [];
  const reminderTimes = state.reminderTimes || [];
  if (medicines.length === 0 || reminderTimes.length === 0) return 0;

  const pendingIds = await readPendingTriggerIds();
  if (!pendingIds) return 0;

  const ringingIds = await readRingingNotificationIds(now);

  const activeMedicines = new Map(medicines.filter(m => m.isActive).map(m => [m.id, m]));
  let armed = 0;

  for (const reminderTime of reminderTimes) {
    if (!reminderTime.isEnabled) continue;
    const medicine = activeMedicines.get(reminderTime.medicineId);
    if (!medicine) continue;

    const alarmId = getAlarmNotificationId(medicine.id, reminderTime.id);
    if (ringingIds.has(alarmId)) continue;
    if (pendingIds.has(alarmId)) {
      const hasBackup = [...pendingIds].some(id =>
        isBackupAlarmFor(id, medicine.id, reminderTime.id)
      );
      if (!hasBackup) {
        // Yedek, ana alarmin GERCEK tetik zamanindan sonra baslamali; tahmin
        // edilen bir zaman ayni dozu iki kez caldirabilir.
        const mainTriggerDate = await readPendingTriggerDate(alarmId);
        if (mainTriggerDate) {
          await scheduleBackupAlarms(
            medicine,
            reminderTime,
            state.settings ?? true,
            mainTriggerDate
          );
        }
      }
      continue;
    }

    const forceNextDay = isTodaysDoseClosed(state.medicineLogs, reminderTime.id, now);
    const notificationId = await scheduleMedicineNotification(
      medicine,
      reminderTime,
      state.settings ?? true,
      false,
      forceNextDay
    );
    if (notificationId) armed += 1;
  }

  if (armed > 0) {
    log.info('Eksik alarmlar kuruldu', { reason, armed });
  } else {
    log.debug('Eksik alarm yok', { reason });
  }
  return armed;
}

/**
 * Kalici depodaki durumdan `ensureUpcomingAlarms` calistirir.
 *
 * Arka plan (headless) yolunda Zustand store henuz hydrate olmamis olabilir;
 * o durumda tek guvenilir kaynak AsyncStorage'daki persist kaydidir
 * (`bootHandler.reRegisterAllAlarms` ile ayni yaklasim).
 */
export async function ensureUpcomingAlarmsFromStorage(reason: string): Promise<number> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.MEDICINE_STORAGE);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { state?: Partial<AlarmContinuityState> };
    const persisted = parsed?.state;
    if (!persisted?.medicines || !persisted?.reminderTimes) return 0;
    return await ensureUpcomingAlarms(
      {
        medicines: persisted.medicines,
        reminderTimes: persisted.reminderTimes,
        medicineLogs: persisted.medicineLogs,
        settings: persisted.settings,
      },
      reason
    );
  } catch (error) {
    log.warn('Kalici depodan alarm onarimi basarisiz', { reason, error: String(error) });
    return 0;
  }
}
