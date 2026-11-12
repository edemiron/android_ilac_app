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
 * - Onceden kurulur; calmalari icin JS gerekmez.
 * - Yalnizca SIRADAKI doz icin kurulur, yedek gunler icin kurulmaz (bekleyen
 *   alarm sayisi sinirli; yedek gun zaten JS'in hic calismadigi istisnadir).
 * - Yineleme GECICIDIR: bir sonraki yineleme gelene kadar ekranda kalir,
 *   sonra kendiliginden kalkar. Kalici olan ana bildirimdir.
 * - "Kilit ekraninda tam ekran alarm" ayari tumden kapaliysa yineleme
 *   kurulmaz: o kullanici her saatte tek bildirimi kendisi secmistir.
 */

import notifee from '@notifee/react-native';
import { createScopedLogger } from '../logger';
import { getNightRepeatNotificationId } from './ids';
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

/** Bir hatirlatmanin bekleyen ve ekranda duran tum gece yinelemelerini iptal eder. */
export async function cancelNightRepeats(
  medicineId: string,
  reminderTimeId: string
): Promise<void> {
  for (let index = 1; index <= MAX_NIGHT_REPEATS; index++) {
    try {
      await notifee.cancelNotification(
        getNightRepeatNotificationId(medicineId, reminderTimeId, index)
      );
    } catch (error) {
      log.warn('Gece yinelemesi iptal edilemedi', { index, error: String(error) });
    }
  }
}
