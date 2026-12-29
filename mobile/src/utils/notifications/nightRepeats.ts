/**
 * Notifications — night repeats ("gece yinelemesi").
 *
 * ⚠️ NEDEN VAR
 * ══════════════════════════════════════════════════════════════════════════
 * Gece Modu (sessiz saatler) icindeki dozda tam ekran alarm ve native ses
 * servisi KAPALIDIR; bildirim kanalinin melodisi yalnizca BIR kez (birkac
 * saniye) calar. Uyuyan hasta bunu kolayca kacirir (cihazda goruldu,
 * 2026-11-13).
 *
 * Cozum: gece dozunun ana bildirimiyle birlikte, erteleme ayarindaki sure ve
 * sayi kadar YINELEME bildirimi onceden kurulur. Tam ekran yine acilmaz —
 * Gece Modu "sessiz" kalir — ama doz yanitlanana kadar bildirim yeniden calar.
 *
 * ── Kurallar ─────────────────────────────────────────────────────────────
 * - Yinelemeler ana alarmin GOLGESIDIR (yedek alarmlarla ayni kural): ana
 *   alarm kimligi iptal edildiginde (`cancelNotification`) silinir, ana alarm
 *   yeniden kuruldugunda yeniden uretilir. Doz cozumlendiginde zincir ana
 *   alarmi yeniden kurdugu icin yinelemeler kendiliginden durur.
 * - ERTELENEN dozun yinelemeleri ayni kuralla ERTELEMENIN golgesidir: kimlikleri
 *   ayridir, cunku erteleme kurulurken ana alarm ertesi gune yeniden kurulur ve
 *   o geceki ana yinelemeleri siler. Hatirlatma basina tek takimdir; yeniden
 *   ertelemek oncekini siler.
 * - Onceden kurulur; calmalari icin JS gerekmez.
 * - Yalnizca SIRADAKI doz icin kurulur, yedek gunler icin kurulmaz (bekleyen
 *   alarm sayisi sinirli; yedek gun zaten JS'in hic calismadigi istisnadir).
 * - Yineleme GECICIDIR: bir sonraki yineleme gelene kadar ekranda kalir,
 *   sonra kendiliginden kalkar. Kalici olan ana bildirimdir.
 * - "Kilit ekraninda tam ekran alarm" ayari tumden kapaliysa yineleme
 *   kurulmaz: o kullanici her saatte tek bildirimi kendisi secmistir.
 */

import notifee, { AlarmType, TriggerType, type Notification } from '@notifee/react-native';
import { createScopedLogger } from '../logger';
import {
  getNightRepeatNotificationId,
  getSnoozeRepeatNotificationId,
  type AlarmNotificationTarget,
} from './ids';
import type { ResolvedNotificationBehavior } from './behavior';

const log = createScopedLogger('NotificationNightRepeat');

/** Ayar ne derse desin kurulacak en fazla yineleme (iptal de bu sayiya gore yapilir). */
export const MAX_NIGHT_REPEATS = 5;

type NightRepeatBehavior = Pick<
  ResolvedNotificationBehavior,
  'quietHoursActive' | 'fullScreenAlarmSettingEnabled' | 'settings'
>;

/** Yineleme araligi (ms) — erteleme suresi ayari; gecersizse 5 dk. */
export function resolveNightRepeatIntervalMs(settings: NightRepeatBehavior['settings']): number {
  const minutes = Number(settings.snoozeDuration);
  return (Number.isFinite(minutes) && minutes >= 1 ? minutes : 5) * 60 * 1000;
}

/**
 * Ana alarmdan sonraki yineleme anlari. Gunduz dozunda (ya da tam ekran alarm
 * ayari kapaliyken) bos liste doner.
 */
export function resolveNightRepeatDates(behavior: NightRepeatBehavior, triggerDate: Date): Date[] {
  if (!behavior.quietHoursActive || !behavior.fullScreenAlarmSettingEnabled) return [];
  const rawCount = Number(behavior.settings.maxSnoozeCount);
  const count = Number.isFinite(rawCount)
    ? Math.min(Math.max(Math.floor(rawCount), 0), MAX_NIGHT_REPEATS)
    : 3;
  const intervalMs = resolveNightRepeatIntervalMs(behavior.settings);
  return Array.from(
    { length: count },
    (_unused, index) => new Date(triggerDate.getTime() + (index + 1) * intervalMs)
  );
}

/**
 * Gece Modu icinde calacak ERTELEMENIN yinelemelerini kurar: `notification`in
 * gecici kopyalari. Gunduz calacaksa hicbir sey kurmaz. Hata, ertelemenin
 * kurulumunu BASARISIZ SAYDIRMAZ.
 */
export async function scheduleSnoozeRepeats(
  { medicineId, reminderTimeId }: AlarmNotificationTarget,
  notification: Notification,
  behavior: NightRepeatBehavior,
  triggerTime: Date
): Promise<void> {
  const timeoutAfter = resolveNightRepeatIntervalMs(behavior.settings);
  try {
    for (const [index, fireAt] of resolveNightRepeatDates(behavior, triggerTime).entries()) {
      await notifee.createTriggerNotification(
        {
          ...notification,
          id: getSnoozeRepeatNotificationId(medicineId, reminderTimeId, index + 1),
          android: { ...notification.android, timeoutAfter },
          data: { ...notification.data, isNightRepeat: 'true' },
        },
        {
          type: TriggerType.TIMESTAMP,
          timestamp: fireAt.getTime(),
          alarmManager: { allowWhileIdle: true, type: AlarmType.SET_ALARM_CLOCK },
        }
      );
    }
  } catch (error) {
    log.warn('Ertelemenin gece yinelemeleri kurulamadi', {
      medicineId,
      reminderTimeId,
      error: String(error),
    });
  }
}

async function cancelRepeats(idAt: (index: number) => string): Promise<void> {
  for (let index = 1; index <= MAX_NIGHT_REPEATS; index++) {
    try {
      await notifee.cancelNotification(idAt(index));
    } catch (error) {
      log.warn('Gece yinelemesi iptal edilemedi', { index, error: String(error) });
    }
  }
}

/** Ana alarmin bekleyen ve ekranda duran tum gece yinelemelerini iptal eder. */
export function cancelNightRepeats(medicineId: string, reminderTimeId: string): Promise<void> {
  return cancelRepeats(index => getNightRepeatNotificationId(medicineId, reminderTimeId, index));
}

/** Ertelenen dozun bekleyen ve ekranda duran tum gece yinelemelerini iptal eder. */
export function cancelSnoozeRepeats(medicineId: string, reminderTimeId: string): Promise<void> {
  return cancelRepeats(index => getSnoozeRepeatNotificationId(medicineId, reminderTimeId, index));
}
