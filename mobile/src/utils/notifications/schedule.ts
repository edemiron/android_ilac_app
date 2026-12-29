/**
 * Notifications — schedule module.
 *
 * Notification zamanlama operasyonlari: expiry reminder, snooze.
 * Sprint 3 (notifications.ts modular).
 */

import notifee, {
  TriggerType,
  TimestampTrigger,
  AlarmType,
  AndroidImportance,
  AndroidVisibility,
  AndroidCategory,
  AndroidStyle,
  type Notification,
} from '@notifee/react-native';
import { addMinutes } from 'date-fns';
import { createScopedLogger } from '../logger';
import { REMINDER_CHANNEL_ID, ALARM_FSI_CHANNEL_ID } from './channels';
import { ALARM_ACTIONS, ALARM_ACTIONS_EN, FULL_SCREEN_ACTION, PRESS_ACTION } from './config';
import {
  buildAlarmTitle,
  buildAlarmSubtitle,
  buildAlarmBody,
  buildSnoozeTitle,
  buildSnoozeBody,
  resolveShownMedicine,
} from './content';
import { cancelNotification } from './cancel';
import { createNotificationChannels } from './channels';
import { buildSnoozeNotificationId, TEST_ALARM_TARGET } from './ids';
// Native AlarmModule'e TEK KOPRU. Argument sayisi bridge tarafinda KATI
// dogrulandigi icin dagilmis `NativeModules.AlarmModule.*` cagrilari yasak.
import {
  scheduleNativeAlarm,
  ALARM_KIND_BACKUPS,
  ALARM_KIND_MAIN,
  ALARM_KIND_SNOOZE,
} from './nativeAlarm';
import { resolveNotificationBehavior, type NotificationSettingsInput } from './behavior';
import { recordDiagnosticEvent } from '../diagnosticTelemetry';
import { isMIUIDevice } from '../miuiHelper';
import { resolveReminderTriggerDate } from './diagnostics';
import {
  getAlarmNotificationId,
  getBackupAlarmNotificationId,
  getNightRepeatNotificationId,
} from './ids';
import { resolveBackupTriggerDates } from './backupAlarms';
import {
  resolveNightRepeatDates,
  resolveNightRepeatIntervalMs,
  scheduleSnoozeRepeats,
} from './nightRepeats';
import type { Medicine, ReminderTime, UserSettings } from '../../types';

const log = createScopedLogger('NotificationSchedule');
/**
 * Son kullanma tarihi hatirlatma bildirimi planla
 */
export async function scheduleExpiryReminder(
  medicine: Medicine,
  expiryDate: string,
  reminderDays: number,
  language: 'tr' | 'en' = 'tr'
): Promise<string | null> {
  try {
    const expiry = new Date(expiryDate);
    const reminderDate = new Date(expiry);
    reminderDate.setDate(reminderDate.getDate() - reminderDays);

    // Bildirim zamani sabah 10:00
    reminderDate.setHours(10, 0, 0, 0);

    // Gecmis tarih kontrolu
    if (reminderDate <= new Date()) {
      log.debug('Son kullanma hatirlatma tarihi gecmis, planlanmadi', {
        medicineName: medicine.name,
        reminderDate: reminderDate.toISOString(),
      });
      return null;
    }

    const notificationId = `expiry-${medicine.id}`;

    // Mevcut bildirimi iptal et
    await cancelNotification(notificationId);

    const trigger: TimestampTrigger = {
      type: TriggerType.TIMESTAMP,
      timestamp: reminderDate.getTime(),
      alarmManager: {
        allowWhileIdle: true,
      },
    };

    // v1.8.2: Emoji kaldirildi (bkz. content.ts).
    const title =
      language === 'tr'
        ? `${medicine.name} - Son Kullanma Tarihi Yaklaşıyor`
        : `${medicine.name} - Expiry Date Approaching`;

    const body =
      language === 'tr'
        ? `${medicine.name} ilacınızın son kullanma tarihine ${reminderDays} gün kaldı.`
        : `${medicine.name} will expire in ${reminderDays} days.`;

    await notifee.createTriggerNotification(
      {
        id: notificationId,
        title,
        body,
        android: {
          channelId: REMINDER_CHANNEL_ID,
          importance: AndroidImportance.HIGH,
          pressAction: PRESS_ACTION,
          smallIcon: 'ic_notification',
          largeIcon: 'ic_launcher',
          color: '#FF6B6B',
          colorized: true,
        },
        data: {
          medicineId: medicine.id,
          type: 'expiry_reminder',
        },
      },
      trigger
    );

    log.debug('Son kullanma hatirlatmasi planlandi', {
      medicineName: medicine.name,
      reminderDate: reminderDate.toISOString(),
      notificationId,
    });

    return notificationId;
  } catch (error) {
    log.error('Son kullanma hatirlatmasi planlanirken hata', error);
    return null;
  }
}

/**
 * Son kullanma tarihi bildirimini iptal et
 */
export async function cancelExpiryReminder(medicineId: string): Promise<void> {
  try {
    await cancelNotification(`expiry-${medicineId}`);
    log.debug('Son kullanma hatirlatmasi iptal edildi', { medicineId });
  } catch (error) {
    log.error('Son kullanma hatirlatmasi iptal edilirken hata', error);
  }
}

/**
 * Erteleme (snooze) parametreleri
 */
export interface ScheduleSnoozeParams {
  medicine: Medicine;
  reminderTime: ReminderTime;
  snoozeDuration?: number;
  snoozeId: string;
  originalScheduledTime: string;
  snoozeCount: number;
  /** Zorunlu: verilmezse gizlenen ilaç adı yazılır, sessiz saat ve melodi yok sayılırdı. */
  settings: UserSettings;
  triggerTime?: Date;
}

/**
 * Erteleme bildirimi planla (kullanici "Ertele" basinca)
 */
export async function scheduleSnoozeNotification(
  params: ScheduleSnoozeParams
): Promise<{ notificationId: string; triggerTime: Date } | null> {
  const {
    medicine,
    reminderTime,
    snoozeDuration = 5,
    snoozeId,
    originalScheduledTime,
    snoozeCount,
    settings,
    triggerTime: explicitTriggerTime,
  } = params;

  try {
    const triggerTime = explicitTriggerTime ?? addMinutes(new Date(), snoozeDuration);
    const notificationId = buildSnoozeNotificationId(medicine.id, reminderTime.id, snoozeId);
    const behavior = resolveNotificationBehavior(medicine, settings, triggerTime);
    const target = { medicineId: medicine.id, reminderTimeId: reminderTime.id };

    await cancelNotification(notificationId, target);

    const trigger: TimestampTrigger = {
      type: TriggerType.TIMESTAMP,
      timestamp: triggerTime.getTime(),
      alarmManager: {
        allowWhileIdle: true,
        type: AlarmType.SET_ALARM_CLOCK,
      },
    };

    const timeStr = triggerTime.toLocaleTimeString('tr-TR', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const shown = resolveShownMedicine(medicine, behavior.hideMedicineName);
    const snoozeTitle = buildSnoozeTitle(shown.name, snoozeCount);
    const snoozeSubtitle = `${timeStr} • Erteleme`;
    const snoozeBody = buildSnoozeBody(
      shown.dosage ? `${shown.dosage} dozu` : 'İlaç hatırlatması',
      timeStr
    );

    const notification: Notification = {
      id: notificationId,
      title: snoozeTitle,
      subtitle: snoozeSubtitle,
      body: snoozeBody,
      android: {
        channelId: behavior.fullScreenAlarm ? ALARM_FSI_CHANNEL_ID : behavior.channelId,
        category: AndroidCategory.ALARM,
        importance: AndroidImportance.HIGH,
        visibility: behavior.hideMedicineName
          ? AndroidVisibility.PRIVATE
          : AndroidVisibility.PUBLIC,
        ongoing: behavior.fullScreenAlarm,
        autoCancel: !behavior.fullScreenAlarm,
        // v2.4.6: Tek Ses Sahibi (Single Audio Owner) İlkesi.
        // Tam ekran alarm açıkken sistem bildirim kanalı SESSIZDIR (ALARM_FSI_CHANNEL_ID, sound: undefined).
        // Sesi, ses seviyesi kalkanını (Volume Shield) ve TTS audio ducking'i yalnızca AlarmScreen yönetir.
        // Çift ses / yankılanma (echo) kesin olarak engellenir.
        loopSound: false,
        fullScreenAction: behavior.fullScreenAlarm ? FULL_SCREEN_ACTION : undefined,
        pressAction: PRESS_ACTION,
        smallIcon: 'ic_notification',
        largeIcon: 'ic_launcher',
        color: medicine.color || '#FF6B6B',
        colorized: true,
        sound: behavior.fullScreenAlarm ? undefined : behavior.sound,
        vibrationPattern: behavior.fullScreenAlarm ? undefined : behavior.vibrationPattern,
        lights: ['#FF0000', 500, 500],
        actions: ALARM_ACTIONS,
        style: {
          type: AndroidStyle.BIGTEXT,
          text: snoozeBody,
          title: snoozeTitle,
          summary: snoozeSubtitle,
        },
      },
      data: {
        medicineId: medicine.id,
        // v1.8.2: Ad artik `data` ile tasiniyor. Arka plan erteleme
        // isleyicisi bunu BASLIKTAN ayristiriyordu; bkz. content.ts.
        medicineName: shown.name,
        reminderTimeId: reminderTime.id,
        scheduledTime: triggerTime.toISOString(),
        originalScheduledTime,
        fullScreenAlarm: behavior.fullScreenAlarm ? 'true' : 'false',
        quietHoursActive: behavior.quietHoursActive ? 'true' : 'false',
        isSnooze: 'true',
        snoozeId,
        snoozeCount: String(snoozeCount),
      },
    };
    await notifee.createTriggerNotification(notification, trigger);

    log.debug('Erteleme bildirimi planlandi', {
      snoozeDuration,
      notificationId,
      snoozeCount,
      quietHoursActive: behavior.quietHoursActive,
    });

    // KRİTİK: Native AlarmManager alarmı YALNIZCA tam ekran alarm etkinken
    // kurulur. Eskiden koşulsuz kuruluyordu; bu yüzden kullanıcı "Kilit
    // ekranında tam ekran alarm" ayarını kapatsa (veya sessiz saatler aktif
    // olsa) bile AlarmReceiver yolu tam ekran alarmı yine açıyordu — yani
    // ayar gerçekte hiçbir şeyi kapatmıyordu.
    if (behavior.fullScreenAlarm) {
      // KIND_SNOOZE: erteleme alarmi ANA alarmdan AYRI bir requestCode alir.
      // Eskiden ayni cift kullanildigi icin 5 dakikalik bir erteleme, ayni
      // hatirlatmanin bir sonraki gunku native alarmini SILIYORDU.
      const armed = await scheduleNativeAlarm(triggerTime.getTime(), target, ALARM_KIND_SNOOZE, {
        ...resolveNativeAlarmText(medicine, behavior.hideMedicineName),
        soundName: settings?.alarmSound,
      });
      if (armed) {
        log.debug('Native AlarmManager snooze alarm kuruldu');
      }
    } else {
      log.debug('Tam ekran alarm kapali — snooze icin native alarm kurulmadi', {
        fullScreenAlarmEnabled: behavior.fullScreenAlarmSettingEnabled,
        quietHoursActive: behavior.quietHoursActive,
      });
    }

    // Gece Modu'nda erteleme de tam ekran acmaz ve melodi tek seferdir; yinelensin.
    await scheduleSnoozeRepeats(target, notification, behavior, triggerTime);

    return { notificationId, triggerTime };
  } catch (error) {
    log.error('Erteleme bildirimi planlanirken hata', error);
    return null;
  }
}

/**
 * Test alarm bildirimi planla
 */
export async function scheduleTestAlarmNotification(
  minutesFromNow: number,
  language: 'tr' | 'en' = 'tr',
  settingsOrFlag?: NotificationSettingsInput
): Promise<string> {
  const seconds = Math.round(minutesFromNow * 60);
  const scheduledTime = new Date(Date.now() + seconds * 1000);
  const behavior = resolveNotificationBehavior(
    {
      id: 'test-medicine',
      name: language === 'tr' ? 'TEST ALARMI' : 'TEST ALARM',
      dosage: language === 'tr' ? 'gerçek doz değil' : 'not a real dose',
      frequency: 1,
      color: '#2196F3',
      isActive: true,
      createdAt: scheduledTime.toISOString(),
      updatedAt: scheduledTime.toISOString(),
      startDate: scheduledTime.toISOString(),
    },
    settingsOrFlag,
    scheduledTime
  );

  log.debug('Test alarm planlaniyor', {
    currentTime: new Date().toISOString(),
    targetTime: scheduledTime.toISOString(),
    delaySeconds: seconds,
  });

  // Kanalin olusturuldugundan emin ol
  await createNotificationChannels();

  // Sabit ID kullan - dismiss icin gerekli
  const testMedicineId = 'test-medicine';
  const testReminderId = 'test-reminder';
  const notifId = `alarm-${testMedicineId}-${testReminderId}`;

  // Onceki test alarmini iptal et — kimlikler acikca gecirilir (bildirim
  // id'si tire ile bolunerek cozumlenemez, bkz. parseAlarmNotificationId).
  await cancelNotification(notifId, TEST_ALARM_TARGET);

  // Saat formati
  const timeStr = scheduledTime.toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  // Bildirim AÇIKÇA test olarak etiketlenir: kullanıcı bunu gerçek bir doz
  // hatırlatması sanmamalı (eskiden "💊 Test İlacı (500mg)" + "Aspirin 500mg
  // almanın zamanı geldi" yazıyordu ve gerçek alarmdan ayırt edilemiyordu).
  const titleText =
    language === 'tr' ? '🧪 TEST ALARMI — gerçek doz değil' : '🧪 TEST ALARM — not a real dose';
  const subtitleText = `${timeStr} • ${language === 'tr' ? 'Kilit ekranı testi' : 'Lock screen test'}`;
  const bodyText =
    language === 'tr'
      ? `Bu bir TEST'tir, ilaç almanız gerekmiyor.\nAlarmın kilit ekranında açıldığını doğrulamak için kuruldu.`
      : `This is a TEST, no medication is due.\nArmed to verify the alarm opens on the lock screen.`;

  const notificationConfig = {
    id: notifId,
    title: titleText,
    subtitle: subtitleText,
    body: bodyText,
    android: {
      channelId: behavior.fullScreenAlarm ? ALARM_FSI_CHANNEL_ID : behavior.channelId,
      category: AndroidCategory.ALARM,
      importance: AndroidImportance.HIGH,
      visibility: AndroidVisibility.PUBLIC,
      ongoing: behavior.fullScreenAlarm,
      autoCancel: !behavior.fullScreenAlarm,
      onlyAlertOnce: false,
      // v2.4.6: Single Audio Owner - tam ekran alarmda bildirim sesi sessizdir.
      loopSound: false,
      fullScreenAction: behavior.fullScreenAlarm ? FULL_SCREEN_ACTION : undefined,
      pressAction: PRESS_ACTION,
      smallIcon: 'ic_notification',
      largeIcon: 'ic_launcher',
      color: '#0D9488',
      colorized: true,
      sound: behavior.fullScreenAlarm ? undefined : behavior.sound,
      vibrationPattern: behavior.fullScreenAlarm ? undefined : behavior.vibrationPattern,
      lights: ['#0D9488', 500, 500] as [string, number, number],
      actions: language === 'tr' ? ALARM_ACTIONS : ALARM_ACTIONS_EN,
      style: {
        type: AndroidStyle.BIGTEXT as never,
        text: bodyText,
        title: titleText,
        summary: subtitleText,
      },
    },
    data: {
      medicineId: testMedicineId,
      reminderTimeId: testReminderId,
      scheduledTime: scheduledTime.toISOString(),
      fullScreenAlarm: behavior.fullScreenAlarm ? 'true' : 'false',
      quietHoursActive: behavior.quietHoursActive ? 'true' : 'false',
      isTestAlarm: 'true',
    },
  };

  try {
    // Minimum 5 saniye (Android kisitlamasi)
    const minSeconds = Math.max(5, seconds);
    const adjustedTime = new Date(Date.now() + minSeconds * 1000);

    // Her zaman createTriggerNotification kullan (setTimeout arka planda calismaz)
    const trigger: TimestampTrigger = {
      type: TriggerType.TIMESTAMP,
      timestamp: adjustedTime.getTime(),
      alarmManager: {
        allowWhileIdle: true,
        type: AlarmType.SET_ALARM_CLOCK,
      },
    };

    log.debug('Trigger olusturuldu', {
      triggerType: trigger.type,
      timestamp: trigger.timestamp,
      delaySeconds: minSeconds,
    });

    const notificationId = await notifee.createTriggerNotification(notificationConfig, trigger);

    // KRİTİK: Native AlarmManager alarmı YALNIZCA tam ekran alarm etkinken
    // kurulur. Eskiden koşulsuz kuruluyordu; bu yüzden kullanıcı "Kilit
    // ekranında tam ekran alarm" ayarını kapatsa (veya sessiz saatler aktif
    // olsa) bile AlarmReceiver yolu tam ekran alarmı yine açıyordu — yani
    // ayar gerçekte hiçbir şeyi kapatmıyordu.
    // Test alarmı da gerçek davranışı yansıtır: ayar kapalıysa test de tam
    // ekran açmaz (yoksa test gerçeği yanlış gösterir).
    if (behavior.fullScreenAlarm) {
      const armed = await scheduleNativeAlarm(
        adjustedTime.getTime(),
        { medicineId: testMedicineId, reminderTimeId: testReminderId },
        ALARM_KIND_MAIN,
        {
          medicineName: 'Test İlacı',
          dosage: '1 Tablet',
          soundName:
            typeof settingsOrFlag === 'object' ? (settingsOrFlag as any)?.alarmSound : undefined,
        }
      );
      if (armed) {
        log.debug('Native AlarmManager alarm kuruldu');
      }
    } else {
      log.debug('Tam ekran alarm kapali — test icin native alarm kurulmadi', {
        fullScreenAlarmEnabled: behavior.fullScreenAlarmSettingEnabled,
        quietHoursActive: behavior.quietHoursActive,
      });
    }

    log.debug('Test alarm basariyla planlandi', { notificationId });

    // Planlanan bildirimleri kontrol et
    const triggers = await notifee.getTriggerNotificationIds();
    log.debug('Planlanan bildirim IDleri', { triggers });

    return notifId;
  } catch (error) {
    log.error('Test alarm planlama hatasi', error);
    throw error;
  }
}
function getInstructionLabel(inst?: string): string {
  switch (inst) {
    case 'before_meal':
      return 'Aç Karnına • ';
    case 'after_meal':
      return 'Tok Karnına • ';
    case 'with_meal':
      return 'Yemekle Birlikte • ';
    case 'before_sleep':
      return 'Gece / Uykudan Önce • ';
    case 'empty_stomach':
      return 'Aç Karnına • ';
    case 'any_time':
    default:
      return '';
  }
}

/**
 * Native tasiyici bildirimin (AlarmReceiver / AlarmAudioService) metni.
 * Gizlilik ayari acikken ad ve doz native tarafa HIC gonderilmez; Kotlin adi
 * bos gorunce genel "İlaç zamanı" metnini yazar.
 */
function resolveNativeAlarmText(
  medicine: Medicine,
  hideMedicineName: boolean
): { medicineName: string | undefined; dosage: string | undefined } {
  return hideMedicineName
    ? { medicineName: undefined, dosage: undefined }
    : { medicineName: medicine.name, dosage: medicine.dosage };
}

/**
 * Bir doz alarmi bildirimini (ana, yedek ya da gece yinelemesi) kurar.
 * Icerik ve davranis hepsinde AYNIDIR; kimlik ve `extraData` degisir.
 *
 * `triggerDate` DOZUN zamanidir (metin ve `scheduledTime` buna gore yazilir).
 * Bildirim baska bir anda calacaksa (gece yinelemesi) `delivery.fireAt`
 * verilir; boylece yinelemeden verilen karar DOGRU doza kaydedilir.
 */
async function createMedicineAlarmTrigger(
  medicine: Medicine,
  reminderTime: ReminderTime,
  triggerDate: Date,
  behavior: ReturnType<typeof resolveNotificationBehavior>,
  notificationId: string,
  extraData: Record<string, string> = {},
  delivery: { fireAt?: Date; timeoutAfterMs?: number } = {}
): Promise<string> {
  const trigger: TimestampTrigger = {
    type: TriggerType.TIMESTAMP,
    timestamp: (delivery.fireAt ?? triggerDate).getTime(),
    alarmManager: {
      allowWhileIdle: true,
      type: AlarmType.SET_ALARM_CLOCK,
    },
  };

  const timeStr = triggerDate.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  const instructionStr = getInstructionLabel(medicine.instructions);
  // v1.8.2: Metin artik `content.ts` icinde kuruluyor (emoji yok, klinik
  // dil, ve baslik bicimi arka plan isleyicisiyle yazili olmayan bir
  // sozlesme olmaktan cikti). Bkz. o dosyanin bas yorumu.
  const resolvedStock =
    typeof medicine.stockCount === 'number'
      ? medicine.stockCount
      : typeof (medicine as any).stock === 'number'
        ? ((medicine as any).stock as number)
        : undefined;
  const shown = resolveShownMedicine(medicine, behavior.hideMedicineName);
  const titleText = buildAlarmTitle(shown.name, shown.dosage);
  const subtitleText = buildAlarmSubtitle(timeStr);
  const bodyText = buildAlarmBody({
    medicineName: shown.name,
    dosage: shown.dosage,
    instructionLabel: instructionStr,
    stockCount: resolvedStock,
    timeLabel: timeStr,
  });

  return notifee.createTriggerNotification(
    {
      id: notificationId,
      title: titleText,
      subtitle: subtitleText,
      body: bodyText,
      android: {
        channelId: behavior.fullScreenAlarm ? ALARM_FSI_CHANNEL_ID : behavior.channelId,
        category: AndroidCategory.ALARM,
        importance: AndroidImportance.HIGH,
        visibility: behavior.hideMedicineName
          ? AndroidVisibility.PRIVATE
          : AndroidVisibility.PUBLIC,
        ongoing: behavior.fullScreenAlarm,
        autoCancel: !behavior.fullScreenAlarm,
        onlyAlertOnce: false,
        timeoutAfter: delivery.timeoutAfterMs,
        // v2.4.6: Tek Ses Sahibi (Single Audio Owner) İlkesi.
        // Tam ekran alarm açıkken sistem bildirim kanalı SESSIZDIR (ALARM_FSI_CHANNEL_ID, sound: undefined).
        // Sesi, ses seviyesi kalkanını (Volume Shield) ve TTS audio ducking'i yalnızca AlarmScreen yönetir.
        // Çift ses / yankılanma (echo) kesin olarak engellenir.
        loopSound: false,
        fullScreenAction: behavior.fullScreenAlarm ? FULL_SCREEN_ACTION : undefined,
        pressAction: PRESS_ACTION,
        smallIcon: 'ic_notification',
        largeIcon: 'ic_launcher',
        color: medicine.color || '#0D9488',
        colorized: true,
        sound: behavior.fullScreenAlarm ? undefined : behavior.sound,
        vibrationPattern: behavior.fullScreenAlarm ? undefined : behavior.vibrationPattern,
        lights: [medicine.color || '#0D9488', 500, 500] as [string, number, number],
        actions: ALARM_ACTIONS,
        style: {
          type: AndroidStyle.BIGTEXT,
          text: bodyText,
          title: titleText,
          summary: subtitleText,
        },
      },
      data: {
        medicineId: medicine.id,
        // v1.8.2: Ad artik `data` ile tasiniyor (bkz. content.ts).
        medicineName: shown.name,
        reminderTimeId: reminderTime.id,
        scheduledTime: triggerDate.toISOString(),
        fullScreenAlarm: behavior.fullScreenAlarm ? 'true' : 'false',
        quietHoursActive: behavior.quietHoursActive ? 'true' : 'false',
        ...extraData,
      },
    },
    trigger
  );
}

/**
 * `after` anindan sonraki calmalar icin yedek alarmlari kurar (bkz.
 * backupAlarms.ts). Kimlik gune baglidir: ayni gun icin yeniden cagrilmasi
 * cift alarm uretmez. Hata, ana alarmin kurulumunu BASARISIZ SAYDIRMAZ.
 * Kurulan yedek sayisini dondurur.
 */
export async function scheduleBackupAlarms(
  medicine: Medicine,
  reminderTime: ReminderTime,
  settingsOrFullScreen: UserSettings | boolean,
  after: Date
): Promise<number> {
  let armed = 0;
  try {
    const triggerDates = resolveBackupTriggerDates(medicine, reminderTime, after);
    for (const [index, triggerDate] of triggerDates.entries()) {
      const behavior = resolveNotificationBehavior(medicine, settingsOrFullScreen, triggerDate);
      await createMedicineAlarmTrigger(
        medicine,
        reminderTime,
        triggerDate,
        behavior,
        getBackupAlarmNotificationId(medicine.id, reminderTime.id, triggerDate),
        { isBackup: 'true' }
      );
      // Tam ekranda bildirim SESSIZDIR; sesi native servis calar. Ana alarmla
      // ayni kosul: ayar kapaliysa (ya da sessiz saatlerde) native kurulmaz.
      if (behavior.fullScreenAlarm) {
        await scheduleNativeAlarm(
          triggerDate.getTime(),
          { medicineId: medicine.id, reminderTimeId: reminderTime.id },
          ALARM_KIND_BACKUPS[index],
          {
            ...resolveNativeAlarmText(medicine, behavior.hideMedicineName),
            soundName:
              typeof settingsOrFullScreen === 'object'
                ? settingsOrFullScreen?.alarmSound
                : undefined,
          }
        );
      }
      armed += 1;
    }
  } catch (error) {
    log.warn('Yedek alarmlar kurulamadi', {
      medicineId: medicine.id,
      reminderTimeId: reminderTime.id,
      error: String(error),
    });
  }
  return armed;
}

/**
 * Gece Modu icindeki doz icin yineleme bildirimlerini kurar (bkz.
 * nightRepeats.ts). Gunduz dozunda hicbir sey kurmaz. Hata, ana alarmin
 * kurulumunu BASARISIZ SAYDIRMAZ. Kurulan yineleme sayisini dondurur.
 */
export async function scheduleNightRepeats(
  medicine: Medicine,
  reminderTime: ReminderTime,
  settingsOrFullScreen: UserSettings | boolean,
  triggerDate: Date
): Promise<number> {
  let armed = 0;
  try {
    const behavior = resolveNotificationBehavior(medicine, settingsOrFullScreen, triggerDate);
    const timeoutAfterMs = resolveNightRepeatIntervalMs(behavior.settings);
    for (const [index, fireAt] of resolveNightRepeatDates(behavior, triggerDate).entries()) {
      await createMedicineAlarmTrigger(
        medicine,
        reminderTime,
        triggerDate,
        behavior,
        getNightRepeatNotificationId(medicine.id, reminderTime.id, index + 1),
        { isNightRepeat: 'true' },
        { fireAt, timeoutAfterMs }
      );
      armed += 1;
    }
  } catch (error) {
    log.warn('Gece yinelemeleri kurulamadi', {
      medicineId: medicine.id,
      reminderTimeId: reminderTime.id,
      error: String(error),
    });
  }
  return armed;
}

export async function scheduleMedicineNotification(
  medicine: Medicine,
  reminderTime: ReminderTime,
  settingsOrFullScreen: UserSettings | boolean = true,
  bypassBuffer: boolean = false,
  /**
   * v1.7.6 — Bu doz ZATEN cozumlendi; sonraki calma YARIN olmali.
   * Doz saatinden once alindiginda ("Erken Al") bugunun saati henuz
   * gecmemis oluyor ve alinmis doz ayni gun tekrar caliyordu.
   */
  forceNextDay: boolean = false
): Promise<string | null> {
  if (!medicine?.id || !reminderTime?.id || !reminderTime?.time) {
    log.warn('scheduleMedicineNotification: Gecersiz parametre, bildirim planlanmadi', {
      hasMedicine: !!medicine,
      hasMedicineId: !!medicine?.id,
      hasReminderTime: !!reminderTime,
      hasReminderTimeId: !!reminderTime?.id,
    });
    return null;
  }

  try {
    await cancelNotification(`alarm-${medicine.id}-${reminderTime.id}`, {
      medicineId: medicine.id,
      reminderTimeId: reminderTime.id,
    });

    const now = new Date();
    // ⚠️ v1.7.7 — `medicine` GECIRILIYOR. Bu olmadan gun kurallari
    // (scheduleType / specificDays / intervalDays / cycle / endDate) hic
    // uygulanmiyor ve alarm HER GUN kuruluyordu. Ayrintili gerekce:
    // `resolveReminderTriggerDate` dosya ici aciklamasi.
    const triggerDate = resolveReminderTriggerDate(
      reminderTime,
      bypassBuffer,
      now,
      forceNextDay,
      medicine
    );

    // Planlanacak gun yok: tedavi bitti (`endDate` gecti) ya da ilac artik
    // etkin degil. Yukarida bu doza ait bildirim ZATEN iptal edildi; burada
    // yeni bir alarm KURULMAZ. Eskiden bu durum hic kontrol edilmiyor ve
    // biten tedavinin alarmi calmaya devam ediyordu.
    if (!triggerDate) {
      log.warn('Bu ilac icin planlanacak gun yok, alarm kurulmadi', {
        name: medicine.name,
        time: reminderTime.time,
        scheduleType: medicine.scheduleType || 'daily',
        endDate: medicine.endDate,
        isActive: medicine.isActive,
      });
      return null;
    }

    const behavior = resolveNotificationBehavior(medicine, settingsOrFullScreen, triggerDate);

    log.debug('Ilac bildirimi planlaniyor', {
      name: medicine.name,
      time: reminderTime.time,
      targetDate: triggerDate.toISOString(),
      isMIUI: isMIUIDevice(),
      quietHoursActive: behavior.quietHoursActive,
      fullScreenAlarm: behavior.fullScreenAlarm,
      channelId: behavior.channelId,
    });

    const notificationId = await createMedicineAlarmTrigger(
      medicine,
      reminderTime,
      triggerDate,
      behavior,
      getAlarmNotificationId(medicine.id, reminderTime.id)
    );

    log.debug('Bildirim planlandi', {
      time: reminderTime.time,
      notificationId,
      quietHoursActive: behavior.quietHoursActive,
    });

    const triggers = await notifee.getTriggerNotificationIds();
    log.debug('Aktif trigger sayisi', { count: triggers.length });

    // KRİTİK: Native AlarmManager alarmı YALNIZCA tam ekran alarm etkinken
    // kurulur. Eskiden koşulsuz kuruluyordu; bu yüzden kullanıcı "Kilit
    // ekranında tam ekran alarm" ayarını kapatsa (veya sessiz saatler aktif
    // olsa) bile AlarmReceiver yolu tam ekran alarmı yine açıyordu — yani
    // ayar gerçekte hiçbir şeyi kapatmıyordu.
    if (behavior.fullScreenAlarm) {
      const armed = await scheduleNativeAlarm(
        triggerDate.getTime(),
        { medicineId: medicine.id, reminderTimeId: reminderTime.id },
        ALARM_KIND_MAIN,
        {
          ...resolveNativeAlarmText(medicine, behavior.hideMedicineName),
          soundName:
            typeof settingsOrFullScreen === 'object' ? settingsOrFullScreen?.alarmSound : undefined,
        }
      );
      if (armed) {
        log.debug('Native AlarmManager scheduleNativeAlarm basariyla kuruldu');
      }
    } else {
      log.debug('Tam ekran alarm kapali — native alarm kurulmadi', {
        medicineId: medicine.id,
        fullScreenAlarmEnabled: behavior.fullScreenAlarmSettingEnabled,
        quietHoursActive: behavior.quietHoursActive,
      });
    }

    // Ana alarm tek atimlik: JS hic calismazsa zincir kopmasin diye sonraki
    // calmalar da onceden kurulur (bkz. backupAlarms.ts).
    await scheduleBackupAlarms(medicine, reminderTime, settingsOrFullScreen, triggerDate);

    // Gece dozu: tam ekran kapali, melodi tek sefer; yanitlanmazsa yinelensin.
    await scheduleNightRepeats(medicine, reminderTime, settingsOrFullScreen, triggerDate);

    return notificationId;
  } catch (error) {
    log.error('Bildirim planlanirken hata', error);
    void recordDiagnosticEvent({
      scope: 'schedule',
      level: 'error',
      message: 'Medicine notification scheduling failed',
      context: {
        medicineId: medicine.id,
        reminderTimeId: reminderTime.id,
      },
    });
    return null;
  }
}

/**
 * Test alarm bildirimi planla
 */
