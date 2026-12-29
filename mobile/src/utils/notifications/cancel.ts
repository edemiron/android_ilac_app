/**
 * Notifications — cancel module.
 *
 * Notification iptal operasyonlari: tek bildirim, ilaca ait tum bildirimler,
 * orphan cleanup. Sprint 3 (notifications.ts modular).
 */

import notifee from '@notifee/react-native';
import { createScopedLogger } from '../logger';
import {
  belongsToMedicine,
  isAlarmNotificationId,
  isBackupAlarmNotificationId,
  isNightRepeatNotificationId,
  isSnoozeNotificationId,
  extractDisplayedMedicineId,
  parseAlarmNotificationId,
  type AlarmNotificationTarget,
} from './ids';
import { cancelNativeAlarmResources, ALARM_KIND_MAIN, ALARM_KIND_SNOOZE } from './nativeAlarm';
import { cancelBackupAlarms } from './backupAlarms';
import { cancelNightRepeats, cancelSnoozeRepeats } from './nightRepeats';

const log = createScopedLogger('NotificationCancel');

/**
 * Bilinen ilaç/hatırlatma kimliklerini store'dan oku.
 *
 * LAZY REQUIRE bilinçli: `cancel.ts` notifications barrel'ında, store da bu
 * barrel'ı import ediyor → statik import dairesel bağımlılık oluşturur.
 */
function readKnownIdsFromStore(): { medicineIds: string[]; reminderTimeIds: string[] } {
  try {
    const storeModule = require('../../stores/medicineStore') as {
      useMedicineStore: {
        getState: () => {
          medicines?: Array<{ id: string }>;
          reminderTimes?: Array<{ id: string }>;
        };
      };
    };
    const state = storeModule.useMedicineStore.getState();
    return {
      medicineIds: (state.medicines || []).map(m => m.id).filter(Boolean),
      reminderTimeIds: (state.reminderTimes || []).map(r => r.id).filter(Boolean),
    };
  } catch (error) {
    log.debug('store kimlikleri okunamadi', { error });
    return { medicineIds: [], reminderTimeIds: [] };
  }
}

/** Store'da hala duruyorsa bu ilacin hatirlatma kimlikleri (lazy require: dairesel bagimlilik). */
function readReminderTimeIdsForMedicine(medicineId: string): string[] {
  try {
    const storeModule = require('../../stores/medicineStore') as {
      useMedicineStore: {
        getState: () => { reminderTimes?: Array<{ id: string; medicineId: string }> };
      };
    };
    return (storeModule.useMedicineStore.getState().reminderTimes || [])
      .filter(item => item.medicineId === medicineId)
      .map(item => item.id)
      .filter(Boolean);
  } catch (_error) {
    return [];
  }
}

/**
 * Tek bir bildirimi iptal et.
 *
 * @param notificationId Notifee bildirim kimliği.
 * @param target Alarm bildirimleri için ilaç/hatırlatma kimlikleri. VERİLMESİ
 *   ÖNERİLİR: bildirim id'si tire ile bölünerek güvenilir şekilde
 *   çözümlenemez (bkz. `parseAlarmNotificationId`). Verilmezse kimlikler
 *   store'daki bilinen kimliklerle eşleştirilerek bulunur; bulunamazsa native
 *   iptal ATLANIR (yanlış kimlikle çağrılmaz) ve uyarı loglanır.
 */
export async function cancelNotification(
  notificationId: string,
  target?: AlarmNotificationTarget
): Promise<void> {
  try {
    await notifee.cancelNotification(notificationId);

    const isAlarm = isAlarmNotificationId(notificationId);
    const isSnooze = isSnoozeNotificationId(notificationId);

    // v1.7.1: ERTELEME de native kaynak birakiyor.
    //
    // Eskiden burada yalnizca `alarm-` onekli kimlikler islenirdi; `snooze-`
    // kimlikleri erken donuyordu. Ama `scheduleSnoozeNotification` da
    // `scheduleNativeAlarm` cagiriyor — sonuc: iptal edilen bir erteleme,
    // arkasinda ARMED bir AlarmManager alarmi ve tam ekran tasiyici bildirim
    // birakiyordu (hayalet tam ekran alarm).
    if (!isAlarm && !isSnooze) {
      return;
    }

    const resolved = target ?? parseAlarmNotificationId(notificationId, readKnownIdsFromStore());

    if (!resolved) {
      log.warn(
        'Alarm bildirim kimligi cozumlenemedi, native iptal atlandi (dogru kimlikleri parametre olarak gecirin)',
        { notificationId }
      );
      return;
    }

    // Yedek alarmlar ana alarmin golgesidir: ana alarm iptal edilince onlar da
    // gider (bkz. backupAlarms.ts). Yeniden kurulum onlari yeniden uretir.
    // Gece yinelemeleri de ayni kurala uyar (bkz. nightRepeats.ts).
    if (isAlarm) {
      await cancelBackupAlarms(resolved.medicineId, resolved.reminderTimeId);
      await cancelNightRepeats(resolved.medicineId, resolved.reminderTimeId);
    } else {
      await cancelSnoozeRepeats(resolved.medicineId, resolved.reminderTimeId);
    }

    await cancelNativeAlarmResources(resolved, isSnooze ? ALARM_KIND_SNOOZE : ALARM_KIND_MAIN);
  } catch (error) {
    log.error('Bildirim iptal edilirken hata', error);
  }
}

/**
 * Belirli bir ilaca ait TUM bildirimleri iptal et.
 * Ilac silindiginde cagrilmali — phantom notification'lar engellenir.
 */
/**
 * Bir ilacin bildirim kimliklerinden hatirlatma kimliklerini cikarir.
 *
 * Ilac kimligi BILINDIGI icin `alarm-<ilac>-<hatirlatma>` guvenle cozulur
 * (genel durumda tire ile bolunemez, bkz. `parseAlarmNotificationId`). Yedek
 * kimliklerinde kuyruktaki `-YYYYMMDD` atilir.
 */
export function collectReminderTimeIds(notificationIds: string[], medicineId: string): string[] {
  const alarmPrefix = `alarm-${medicineId}-`;
  const backupPrefix = `backup-${medicineId}-`;
  const found = new Set<string>();
  for (const id of notificationIds) {
    if (id.startsWith(alarmPrefix)) {
      const rest = id.slice(alarmPrefix.length);
      if (rest) found.add(rest);
    } else if (id.startsWith(backupPrefix)) {
      const rest = id.slice(backupPrefix.length).replace(/-\d{8}$/, '');
      if (rest) found.add(rest);
    }
  }
  return [...found];
}

export async function cancelMedicineNotifications(medicineId: string): Promise<void> {
  try {
    const triggerIds = await notifee.getTriggerNotificationIds();
    const medicineNotificationIds = triggerIds.filter(id => belongsToMedicine(id, medicineId));

    // ⚠️ Native alarmlar ACIKCA iptal edilir. Bu fonksiyon cogu zaman ilac
    // store'dan SILINDIKTEN sonra cagrilir; eskiden `cancelNotification`
    // kimlikleri store'dan cozmeye calisiyor, bulamayinca native iptali
    // atliyordu. Sonuc: silinen ilacin AlarmManager alarmlari (ana + yedekler)
    // kurulu kaliyor ve ertesi gun caliyordu (cihazda dogrulandi, 2026-11-12).
    const reminderTimeIds = new Set(collectReminderTimeIds(medicineNotificationIds, medicineId));
    const knownReminderTimeIds = readReminderTimeIdsForMedicine(medicineId);
    knownReminderTimeIds.forEach(id => reminderTimeIds.add(id));

    for (const reminderTimeId of reminderTimeIds) {
      // Ana alarm + yedekler + ikisinin native yuvalari.
      await cancelNotification(`alarm-${medicineId}-${reminderTimeId}`, {
        medicineId,
        reminderTimeId,
      });
    }

    for (const notifId of medicineNotificationIds) {
      // Calmis bir ertelemenin kendisi listede yoktur ama yinelemeleri hala bekleyebilir.
      if (isNightRepeatNotificationId(notifId)) await notifee.cancelNotification(notifId);
      if (!isSnoozeNotificationId(notifId)) continue;
      const rest = notifId.slice(`snooze-${medicineId}-`.length);
      const reminderTimeId = [...reminderTimeIds]
        .sort((x, y) => y.length - x.length)
        .find(candidate => rest === candidate || rest.startsWith(`${candidate}-`));
      await cancelNotification(
        notifId,
        reminderTimeId ? { medicineId, reminderTimeId } : undefined
      );
      log.debug('Erteleme bildirimi ve native alarm iptal edildi', { notifId, medicineId });
    }

    const displayedNotifications = await notifee.getDisplayedNotifications();
    for (const notif of displayedNotifications) {
      const displayedMedicineId = extractDisplayedMedicineId(notif);
      if (
        notif.id &&
        (displayedMedicineId === medicineId || belongsToMedicine(notif.id, medicineId))
      ) {
        await notifee.cancelDisplayedNotification(notif.id);
        log.debug('Goruntulen bildirim iptal edildi', { notifId: notif.id, medicineId });
      }
    }

    log.debug('Ilaca ait tum bildirimler iptal edildi', {
      medicineId,
      cancelledCount: medicineNotificationIds.length,
    });
  } catch (error) {
    log.error('Ilac bildirimleri iptal edilirken hata', error);
  }
}

/**
 * Yetim (orphan) bildirimleri temizle.
 * Gecerli ilac ID'leri ile eslesmeyenleri iptal eder.
 * Uygulama acilisinda cagrilmali.
 */
export async function cleanupOrphanNotifications(validMedicineIds: string[]): Promise<number> {
  try {
    // Test alarmi her zaman gecerli kabul edilir
    const validIds = new Set([...validMedicineIds, 'test-medicine']);
    const validMedicineIdList = Array.from(validIds);

    const triggerIds = await notifee.getTriggerNotificationIds();
    let cancelledCount = 0;

    for (const triggerId of triggerIds) {
      const isKnownMedicine = validMedicineIdList.some(medicineId =>
        belongsToMedicine(triggerId, medicineId)
      );

      // Legacy snooze ID'leri medicineId icermeyebilir; yanlis pozitif silmeyi onlemek icin atla.
      if (
        (isAlarmNotificationId(triggerId) ||
          isBackupAlarmNotificationId(triggerId) ||
          isNightRepeatNotificationId(triggerId)) &&
        !isKnownMedicine
      ) {
        await notifee.cancelNotification(triggerId);
        cancelledCount++;
        log.debug('Yetim alarm bildirimi iptal edildi', { triggerId });
      } else if (isSnoozeNotificationId(triggerId) && !isKnownMedicine) {
        log.debug('MedicineId cozumlenemeyen snooze trigger atlandi', { triggerId });
      }
    }

    // Goruntulenen bildirimleri de kontrol et
    const displayedNotifications = await notifee.getDisplayedNotifications();
    for (const notif of displayedNotifications) {
      if (!notif.id) continue;

      const medicineId = extractDisplayedMedicineId(notif);
      const isKnownMedicine =
        (medicineId && validIds.has(medicineId)) ||
        validMedicineIdList.some(validMedicineId => belongsToMedicine(notif.id, validMedicineId));

      if (
        (isAlarmNotificationId(notif.id) ||
          isSnoozeNotificationId(notif.id) ||
          isBackupAlarmNotificationId(notif.id) ||
          isNightRepeatNotificationId(notif.id)) &&
        !isKnownMedicine
      ) {
        await notifee.cancelDisplayedNotification(notif.id);
        cancelledCount++;
        log.debug('Goruntulen yetim bildirim iptal edildi', { notifId: notif.id, medicineId });
      }
    }

    if (cancelledCount > 0) {
      log.debug('Yetim bildirim temizligi tamamlandi', {
        cancelledCount,
        validMedicineCount: validMedicineIds.length,
      });
    }

    return cancelledCount;
  } catch (error) {
    log.error('Yetim bildirim temizligi sirasinda hata', error);
    return 0;
  }
}
