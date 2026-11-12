/**
 * Notifications — backup alarms ("yedek alarmlar").
 *
 * ⚠️ NEDEN VAR
 * ══════════════════════════════════════════════════════════════════════════
 * Ana doz alarmi TEK ATIMLIKTIR ve bir sonraki calmayi JS kurar (bkz.
 * `continuity.ts`). JS HIC calismazsa zincir kopar: uygulama olu, hasta
 * bildirime dokunmuyor ve isletim sistemi arka plan gorevini baslatmiyorsa
 * (Doze, agresif OEM pil yonetimi) ertesi gunun alarmini kuracak kimse yoktur.
 *
 * Cozum: ana alarm kurulurken ondan SONRAKI `BACKUP_ALARM_COUNT` calma da
 * ayri kimliklerle (`backup-<med>-<rt>-<YYYYMMDD>`) onceden kurulur. Bunlar
 * tam birer alarm bildirimidir (ses, dugmeler, tam ekran); calmalari icin
 * JS gerekmez.
 *
 * ── Kurallar ─────────────────────────────────────────────────────────────
 * - Yedekler ana alarmin GOLGESIDIR: ana alarm kimligi iptal edildiginde
 *   (`cancelNotification`) yedekler de iptal edilir, ana alarm yeniden
 *   kuruldugunda (`scheduleMedicineNotification`) yeniden uretilir. Boylece
 *   saat degisikligi, silme, devre disi birakma icin ayri yol gerekmez.
 * - Yedek, ana alarmin tetik zamanindan KESINLIKLE sonradir; ayni dozu iki
 *   kez caldirmaz.
 * - Yedekler icin native `setAlarmClock` kurulmaz (requestCode uzayi
 *   hatirlatma basina tektir). Kilit ekranini bildirimin kendi
 *   `fullScreenAction`'i acar.
 */

import notifee from '@notifee/react-native';
import { createScopedLogger } from '../logger';
import { resolveReminderTriggerDate } from './diagnostics';
import { isBackupAlarmFor } from './ids';
import type { Medicine, ReminderTime } from '../../types';

const log = createScopedLogger('NotificationBackup');

/**
 * Ana alarmdan sonra onceden kurulan calma sayisi.
 *
 * 3 = hic JS calismadan ust uste 4 gun (ana + 3) hatirlatma. Daha buyuk bir
 * sayi Android'in uygulama basina ~500 bekleyen alarm sinirina yaklasir
 * (40 hatirlatma x (1 ana + 1 native + N yedek)).
 */
export const BACKUP_ALARM_COUNT = 3;

/**
 * `after` anindan SONRAKI ilk `count` calma zamani (gun kurallari ve `endDate`
 * uygulanir). Planlanacak gun kalmadiginda liste kisa doner.
 */
export function resolveBackupTriggerDates(
  medicine: Medicine,
  reminderTime: ReminderTime,
  after: Date,
  count: number = BACKUP_ALARM_COUNT
): Date[] {
  const dates: Date[] = [];
  let reference = after;
  for (let i = 0; i < count; i++) {
    // bypassBuffer=true: duman testi (smoke) zamani yedeklere uygulanmaz.
    const next = resolveReminderTriggerDate(reminderTime, true, reference, false, medicine);
    if (!next || next.getTime() <= reference.getTime()) break;
    dates.push(next);
    reference = next;
  }
  return dates;
}

/**
 * Bir hatirlatmanin bekleyen VE ekranda duran tum yedek alarmlarini iptal
 * eder. Iptal edilen kimlik sayisini dondurur.
 */
export async function cancelBackupAlarms(
  medicineId: string,
  reminderTimeId: string
): Promise<number> {
  const ids = new Set<string>();
  try {
    const pending = await notifee.getTriggerNotificationIds();
    for (const id of Array.isArray(pending) ? pending : []) {
      if (isBackupAlarmFor(id, medicineId, reminderTimeId)) ids.add(id);
    }
  } catch (error) {
    log.warn('Bekleyen yedek alarmlar okunamadi', { error: String(error) });
  }
  try {
    const displayed = await notifee.getDisplayedNotifications();
    for (const item of Array.isArray(displayed) ? displayed : []) {
      const id = item?.notification?.id ?? item?.id;
      if (isBackupAlarmFor(id, medicineId, reminderTimeId)) ids.add(id as string);
    }
  } catch (error) {
    log.warn('Gosterilen yedek alarmlar okunamadi', { error: String(error) });
  }

  let cancelled = 0;
  for (const id of ids) {
    try {
      await notifee.cancelNotification(id);
      cancelled += 1;
    } catch (error) {
      log.warn('Yedek alarm iptal edilemedi', { id, error: String(error) });
    }
  }
  return cancelled;
}
