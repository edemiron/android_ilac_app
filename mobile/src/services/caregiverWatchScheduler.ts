/**
 * Caregiver Watch Scheduler Service
 *
 * Takip edilen hastaların ilaç saatlerinde bakıcının telefonunda
 * yerel donanım alarmları / bildirimleri (Notifee Trigger Notification) planlar.
 *
 * Bu sayede:
 * - İnternet kesilse bile,
 * - Uygulama tamamen kapalı olsa bile,
 * - Push sunucularında gecikme olsa bile,
 *
 * Bakıcının telefonu tam doz saatinde yerel olarak çalar ve bildirimi ekrana basar.
 */

import notifee, {
  TimestampTrigger,
  TriggerType,
  AlarmType,
  AndroidImportance,
  AndroidVisibility,
} from '@notifee/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '../constants';
import { createScopedLogger } from '../utils/logger';
import { withTimeout } from '../utils/withTimeout';
import { CAREGIVER_ALERT_CHANNEL_ID } from '../utils/notifications/channels';
import { CAREGIVER_WATCH_ID_PREFIX } from '../utils/notifications/ids';
import { CAREGIVER_ALERT_VIBRATION } from '../utils/notifications/vibration';
import { auth } from '../config/firebase';
import {
  fetchWatchablePatientIds,
  getPatientFullSchedule,
  getPatientsForCaregiver,
} from './caregiverService';
import type { PatientInfo } from '../types';
import { findDoseLogOnLocalDate } from '../domain/doseLog';
import { zonedWallTimeToDate } from '../domain/timeZone';

const log = createScopedLogger('CaregiverWatchScheduler');

const WATCH_NOTIFICATION_TYPE = 'caregiver_watch_dose';

/** Bir hastanın bütün takip bildirimlerinin kimliği bu önekle başlar. */
const watchIdPrefix = (patientId: string) => `${CAREGIVER_WATCH_ID_PREFIX}${patientId}_`;

/** Hastanın programı bu sürede okunamazsa eşitleme bırakılır; sonraki eşitlemeleri kilitlemez. */
const SCHEDULE_READ_TIMEOUT_MS = 30_000;

/**
 * "İlacını aldı" push'uyla iptal edilen bildirimler (kimlik → doz zamanı). Hasta geçmiş iznini
 * kapattıysa eşitleme dozun alındığını göremez; bildirimi geri kurmasın. Diskte tutulur, çünkü
 * kapalı uygulamanın süreci iki push arasında ölür. Kayıt sayısı hatırlatma sayısıyla sınırlıdır:
 * kimlik her gün aynıdır, yalnız zamanı değişir.
 */
async function readTakenByPush(): Promise<Record<string, string>> {
  try {
    return JSON.parse((await AsyncStorage.getItem(STORAGE_KEYS.CAREGIVER_TAKEN_WATCHES)) ?? '{}');
  } catch (error) {
    log.warn('Alınan dozların kaydı okunamadı', { error });
    return {};
  }
}

/** Birleştirerek yazar: aynı anda işlenen iki push birbirinin kaydını ezmez. */
async function rememberTakenByPush(taken: Record<string, string>): Promise<void> {
  try {
    await AsyncStorage.mergeItem(STORAGE_KEYS.CAREGIVER_TAKEN_WATCHES, JSON.stringify(taken));
  } catch (error) {
    log.warn('Alınan dozların kaydı yazılamadı', { error });
  }
}

/** Hasta başına süren son eşitleme ve onun ardında bekleyen (henüz okumaya başlamamış) eşitleme. */
const latestSync = new Map<string, Promise<void>>();
const waitingSync = new Map<string, Promise<void>>();

/**
 * Aynı hastanın eşitlemeleri sırayla çalışır: eski veriyi okumuş yavaş bir eşitleme, yenisinin
 * iptal ettiği bildirimi geri kuramasın. Bekleyen eşitleme zaten en güncel veriyi okuyacağı
 * için üst üste gelen istekler onu paylaşır.
 */
function syncPatientDoseWatches(patientId: string, patientName: string): Promise<void> {
  const waiting = waitingSync.get(patientId);
  if (waiting) return waiting;

  const sync = (latestSync.get(patientId) ?? Promise.resolve()).then(() => {
    waitingSync.delete(patientId);
    return schedulePatientDoseWatches(patientId, patientName);
  });
  waitingSync.set(patientId, sync);
  latestSync.set(patientId, sync);
  return sync;
}

/**
 * Takip edilen tüm hastalar için yerel doz takip bildirimlerini planla
 */
export async function syncCaregiverWatchSchedules(patients: PatientInfo[]): Promise<void> {
  try {
    if (!patients || patients.length === 0) {
      log.debug('Planlanacak hasta yok');
      return;
    }

    log.info('Hastalar için yerel takip bildirimleri planlanıyor', {
      count: patients.length,
    });

    for (const patient of patients) {
      if (!patient.id) continue;
      await syncPatientDoseWatches(patient.id, patient.name || 'Hastanız');
    }
  } catch (error) {
    log.error('syncCaregiverWatchSchedules hata', error);
  }
}

/**
 * Belirli bir hasta için bugünkü dozları yerel olarak planla; alınmış ya da artık bugünün
 * dozu olmayanların (kapatılan, silinen, saati değişen) kurulu bildirimini iptal et.
 */
async function schedulePatientDoseWatches(patientId: string, patientName: string): Promise<void> {
  try {
    const fullSchedule = await withTimeout(
      getPatientFullSchedule(patientId),
      SCHEDULE_READ_TIMEOUT_MS,
      'Hastanın programı zamanında okunamadı'
    );
    // Okunamayan program "doz yok" demek değildir: kurulu bildirimlere dokunma.
    if (!fullSchedule.scheduleReadable) {
      log.debug('Hastanın programı okunamadı, kurulu bildirimler korunuyor', { patientId });
      return;
    }

    // ⚠️ v1.7.10 — YEREL gun. UTC gunu kullanmak TR'de 00:00-03:00 arasinda
    // "bugun"u bir onceki gun sayiyordu; bakici o saatlerdeki dozlar icin
    // yanlis gunun takibini kuruyordu. Gun HASTANIN saat diliminde hesaplanir
    // (`getPatientFullSchedule`); saat dilimi bilinmiyorsa bakicinin saat dilimi.
    const todayStr = fullSchedule.todayKey;
    const patientTimeZone = fullSchedule.patientTimeZone;
    const takenByPush = fullSchedule.historyReadable ? {} : await readTakenByPush();

    const openDoses = fullSchedule.todayReminderTimes
      .map((rt: any) => {
        const med = (fullSchedule.medicines || []).find((m: any) => m.id === rt.medicineId) || {
          name: rt.medicineName || 'İlaç',
          dosage: '',
        };

        // Aynı ilaç + aynı YEREL gün + aynı hatırlatma/saat. Eski eşleme günü hiç
        // kontrol etmiyordu (son 100 kayıttaki DÜNKÜ log bugünü "alındı" gösterip
        // takibi susturuyordu). Bkz. domain/doseLog.ts findDoseLogOnLocalDate.
        const matchingLog = findDoseLogOnLocalDate<any>(
          fullSchedule.logs,
          {
            medicineId: rt.medicineId,
            reminderTimeId: rt.id,
            time: rt.time,
            medicineName: med.name,
          },
          todayStr,
          patientTimeZone
        );

        return {
          notifId: `${watchIdPrefix(patientId)}${rt.medicineId}_${rt.id}_${(rt.time || '12:00').replace(':', '')}`,
          reminderTimeId: rt.id,
          medicineId: rt.medicineId,
          medicineName: med.name || 'İlaç',
          dosage: med.dosage || '',
          time: rt.time || '12:00',
          status: matchingLog ? matchingLog.status : 'pending',
          scheduledTime: `${todayStr}T${rt.time || '12:00'}:00`,
        };
      })
      .filter(dose => dose.status !== 'taken' && takenByPush[dose.notifId] !== dose.scheduledTime)
      .sort((a, b) => a.time.localeCompare(b.time));

    await cancelStaleWatches(patientId, new Set(openDoses.map(dose => dose.notifId)));

    const now = Date.now();

    for (const dose of openDoses) {
      // Doz saati hastanin duvar saatidir; hastanin saat dilimi biliniyorsa gercek ani
      // oradan hesapla (yoksa `new Date(yerel metin)` bakicinin saat dilimini varsayar).
      const scheduledDate =
        (patientTimeZone ? zonedWallTimeToDate(todayStr, dose.time, patientTimeZone) : null) ??
        new Date(dose.scheduledTime);
      const doseTimeMs = scheduledDate.getTime();

      // Saati geçmiş dozu atla: bildirimi çalmıştır. Eşitleme, bakıcı o bildirime dokunup
      // uygulamayı açınca ya da sessiz push gelince de çalışır; ikinci kez çaldırmamalı.
      if (doseTimeMs <= now) {
        continue;
      }

      const { notifId } = dose;
      const timeStr = dose.time;

      const trigger: TimestampTrigger = {
        type: TriggerType.TIMESTAMP,
        timestamp: Math.max(doseTimeMs, now + 5000), // En az 5 sn sonra
        alarmManager: {
          allowWhileIdle: true,
          type: AlarmType.SET_EXACT_AND_ALLOW_WHILE_IDLE,
        },
      };

      // v1.8.2: Emoji kaldirildi (bkz. notifications/content.ts).
      const title = `${patientName} • ${dose.medicineName} (${timeStr})`;
      const body = `${dose.dosage ? `${dose.dosage} - ` : ''}İlaç saati geldi. Durumu kontrol etmek veya hatırlatmak için dokunun.`;

      await notifee.createTriggerNotification(
        {
          id: notifId,
          title,
          body,
          android: {
            channelId: CAREGIVER_ALERT_CHANNEL_ID,
            importance: AndroidImportance.HIGH,
            visibility: AndroidVisibility.PUBLIC,
            pressAction: {
              id: 'default',
            },
            sound: 'default',
            vibrationPattern: CAREGIVER_ALERT_VIBRATION,
          },
          data: {
            type: WATCH_NOTIFICATION_TYPE,
            patientId,
            patientName,
            medicineId: dose.medicineId,
            medicineName: dose.medicineName,
            scheduledTime: dose.scheduledTime,
            // "Hasta Aldı" işleyicisinin okuduğu adlarla aynı veri (günlü yerel doz zamanı).
            doseTime: dose.scheduledTime,
            reminderTimeId: dose.reminderTimeId,
            patientTimeZone: patientTimeZone ?? '',
          },
        },
        trigger
      );

      log.debug('Hasta dozu için yerel takip bildirimi planlandı', {
        patientName,
        medicine: dose.medicineName,
        time: timeStr,
        notifId,
      });
    }
  } catch (error) {
    log.error('schedulePatientDoseWatches hata', { patientId, error });
  }
}

/**
 * Hastanın, `openIds` dışında kalan kurulu (henüz çalmamış) takip bildirimlerini iptal eder.
 * Hata fırlatmaz: iptal edilemeyen eski bildirim, geçerli dozların kurulmasını engellememeli.
 */
async function cancelStaleWatches(patientId: string, openIds: Set<string>): Promise<void> {
  try {
    const pendingIds = await notifee.getTriggerNotificationIds();
    const staleIds = pendingIds.filter(
      id => id.startsWith(watchIdPrefix(patientId)) && !openIds.has(id)
    );
    if (staleIds.length === 0) return;

    await notifee.cancelTriggerNotifications(staleIds);
    log.info('Geçersiz kalan takip bildirimleri iptal edildi', {
      patientId,
      count: staleIds.length,
    });
  } catch (error) {
    log.warn('Geçersiz kalan takip bildirimleri iptal edilemedi', { patientId, error });
  }
}

/**
 * Bakıcının artık izleyemediği hastaların (ilişkisi biten, hesabını silen, program iznini
 * kapatan) kurulu bildirimlerini iptal eder. Hasta listesi okunamazsa hiçbirine dokunmaz.
 */
export async function cancelFormerPatientWatches(caregiverId: string): Promise<void> {
  try {
    // Programı ilişki bitmeden okumuş eşitleme bildirimi sonradan kurmasın: önce bitsin.
    await Promise.all(latestSync.values());

    // Liste bildirimlerden SONRA okunur: arada eklenen hastanın bildirimi silinmesin.
    const watchIds = (await notifee.getTriggerNotificationIds()).filter(id =>
      id.startsWith(CAREGIVER_WATCH_ID_PREFIX)
    );
    if (watchIds.length === 0) return;
    const validPrefixes = (await fetchWatchablePatientIds(caregiverId)).map(watchIdPrefix);

    const formerIds = watchIds.filter(id => !validPrefixes.some(prefix => id.startsWith(prefix)));
    if (formerIds.length === 0) return;
    await notifee.cancelTriggerNotifications(formerIds);
    log.info('Artık izlenmeyen hastaların bildirimleri iptal edildi', { count: formerIds.length });
  } catch (error) {
    log.warn('Artık izlenmeyen hastaların bildirimleri denetlenemedi', { error });
  }
}

/**
 * "Hasta ilacını aldı" push'u geldiğinde o dozun kurulu bildirimini iptal eder.
 *
 * Uygulama kapalıyken arka plan işleyicisinden çağrılır; bu yüzden buluta gitmez, dozu
 * bildirimin kendi verisiyle eşler. Hata fırlatmaz: push her durumda gösterilmeli.
 */
export async function cancelWatchForTakenDose(
  push: Record<string, unknown> | undefined
): Promise<void> {
  if (push?.type !== 'caregiver_alert' || push.status !== 'taken') return;

  try {
    const text = (value: unknown) => (typeof value === 'string' ? value : '');
    const takenLog = {
      medicineId: text(push.medicineId),
      medicineName: text(push.medicineName),
      reminderTimeId: text(push.reminderTimeId),
      scheduledTime: text(push.doseTime) || text(push.scheduledTime),
      status: 'taken',
    };

    const pending = await notifee.getTriggerNotifications();
    const taken: Record<string, string> = {};
    for (const { notification } of pending) {
      const watch = notification.data;
      if (watch?.type !== WATCH_NOTIFICATION_TYPE || watch.patientId !== push.patientId) continue;
      const [day, time] = text(watch.scheduledTime).split('T');
      const isTaken = findDoseLogOnLocalDate(
        [takenLog],
        {
          medicineId: text(watch.medicineId),
          medicineName: text(watch.medicineName),
          reminderTimeId: text(watch.reminderTimeId),
          time: time?.slice(0, 5),
        },
        day,
        text(watch.patientTimeZone) || undefined
      );
      if (isTaken && notification.id) taken[notification.id] = text(watch.scheduledTime);
    }
    const takenIds = Object.keys(taken);
    if (takenIds.length === 0) return;

    // Kayıt iptalden ÖNCE yazılır: araya giren eşitleme bildirimi geri kuramasın.
    await rememberTakenByPush(taken);
    await notifee.cancelTriggerNotifications(takenIds);
  } catch (error) {
    log.warn('Alınan dozun takip bildirimi iptal edilemedi', { error });
  }
}

/**
 * Sessiz "hastanın programı değişti" push'u (server/functions/scheduleChange.js): programı
 * yeniden okuyup kurulu bildirimleri eşitler; bakıcı artık o hastayı izleyemiyorsa
 * bildirimlerini siler. Uygulama kapalıyken arka plan işleyicisinden
 * çağrılır. Mesaj bu türdense `true` döner; içeriği yoktur, ekranda gösterilmemeli.
 */
export async function resyncWatchesFromPush(
  push: Record<string, unknown> | undefined
): Promise<boolean> {
  if (push?.type !== 'caregiver_schedule_changed') return false;

  try {
    await auth.authStateReady();
    const caregiverId = auth.currentUser?.uid;
    if (caregiverId) {
      const patients = await getPatientsForCaregiver(caregiverId);
      await syncCaregiverWatchSchedules(patients.filter(({ id }) => id === push.patientId));
      await cancelFormerPatientWatches(caregiverId);
    }
  } catch (error) {
    log.warn('Program değişikliği işlenemedi', { error });
  }
  return true;
}
