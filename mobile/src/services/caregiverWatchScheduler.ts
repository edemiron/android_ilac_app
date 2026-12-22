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
import { createScopedLogger } from '../utils/logger';
import { getPatientFullSchedule } from './caregiverService';
import type { PatientInfo } from '../types';
import { findDoseLogOnLocalDate } from '../domain/doseLog';
import { zonedWallTimeToDate } from '../domain/timeZone';

const log = createScopedLogger('CaregiverWatchScheduler');

const CAREGIVER_WATCH_CHANNEL = 'caregiver-live-alerts-v1';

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
      await schedulePatientDoseWatches(patient.id, patient.name || 'Hastanız');
    }
  } catch (error) {
    log.error('syncCaregiverWatchSchedules hata', error);
  }
}

/**
 * Belirli bir hasta için bugünkü dozları yerel olarak planla
 */
async function schedulePatientDoseWatches(patientId: string, patientName: string): Promise<void> {
  try {
    const fullSchedule = await getPatientFullSchedule(patientId);
    if (
      !fullSchedule ||
      !fullSchedule.todayReminderTimes ||
      fullSchedule.todayReminderTimes.length === 0
    ) {
      log.debug('Hasta için planlanacak doz bulunamadı', { patientId });
      return;
    }

    // ⚠️ v1.7.10 — YEREL gun. UTC gunu kullanmak TR'de 00:00-03:00 arasinda
    // "bugun"u bir onceki gun sayiyordu; bakici o saatlerdeki dozlar icin
    // yanlis gunun takibini kuruyordu. Gun HASTANIN saat diliminde hesaplanir
    // (`getPatientFullSchedule`); saat dilimi bilinmiyorsa bakicinin saat dilimi.
    const todayStr = fullSchedule.todayKey;
    const patientTimeZone = fullSchedule.patientTimeZone;

    const todayDoses = (fullSchedule.todayReminderTimes || [])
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
          reminderTimeId: rt.id,
          medicineId: rt.medicineId,
          medicineName: med.name || 'İlaç',
          dosage: med.dosage || '',
          time: rt.time || '12:00',
          status: matchingLog ? matchingLog.status : 'pending',
          scheduledTime: `${todayStr}T${rt.time || '12:00'}:00`,
        };
      })
      .sort((a: any, b: any) => a.time.localeCompare(b.time));

    const now = Date.now();

    for (const dose of todayDoses) {
      // Doz saati hastanin duvar saatidir; hastanin saat dilimi biliniyorsa gercek ani
      // oradan hesapla (yoksa `new Date(yerel metin)` bakicinin saat dilimini varsayar).
      const scheduledDate =
        (patientTimeZone ? zonedWallTimeToDate(todayStr, dose.time, patientTimeZone) : null) ??
        new Date(dose.scheduledTime);
      const doseTimeMs = scheduledDate.getTime();

      // Geçmiş dozları atla (son 5 dakikadan eski olanlar)
      if (doseTimeMs < now - 5 * 60 * 1000) {
        continue;
      }

      // Halihazırda alınmış dozları atla
      if (dose.status === 'taken') {
        continue;
      }

      const notifId = `caregiver_watch_${patientId}_${dose.medicineId}_${dose.reminderTimeId}_${dose.time.replace(':', '')}`;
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
            channelId: CAREGIVER_WATCH_CHANNEL,
            importance: AndroidImportance.HIGH,
            visibility: AndroidVisibility.PUBLIC,
            pressAction: {
              id: 'default',
            },
            sound: 'default',
            vibrationPattern: [0, 250, 250, 250],
          },
          data: {
            type: 'caregiver_watch_dose',
            patientId,
            patientName,
            medicineId: dose.medicineId,
            medicineName: dose.medicineName,
            scheduledTime: dose.scheduledTime,
            // "Hasta Aldı" işleyicisinin okuduğu adlarla aynı veri (günlü yerel doz zamanı).
            doseTime: dose.scheduledTime,
            reminderTimeId: dose.reminderTimeId,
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
