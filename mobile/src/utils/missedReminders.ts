/**
 * Missed Reminders Utility
 *
 * Marks medicine reminders as missed when scheduled time has passed
 * and no action (taken/skipped) was recorded.
 */
import { subDays } from 'date-fns';
import { generateId } from './idGenerator';
import { isMedicineScheduledForDate } from './timeCalculator';
import { Medicine, ReminderTime, MedicineLog, Snooze } from '../types';
import { getLocalDateKey, getScheduledLocalDateKey, isLogOnLocalDate } from '../domain/doseLog';

/**
 * Default grace period in minutes.
 * Reminders are not marked as missed immediately - user has time to respond.
 *
 * `cleanupStaleSnoozes` ertelemeyi bu süre dolana kadar silmez: kayıt daha önce giderse
 * süre yeniden dozun ilk saatinden sayılırdı.
 */
export const DEFAULT_GRACE_PERIOD_MINUTES = 60;

/**
 * Doz saatinden sonra ilacın planı değişmiş olabilir mi?
 *
 * Hatırlatmalar yalnız ŞİMDİKİ saatleri taşır. İlaç sonradan eklendiyse ya da saatleri değiştiyse
 * önceki günde o saatte bir doz hiç olmamış olabilir; olmayan doz "kaçırıldı" yazılıp bakıcıya
 * bildirilmemelidir. Stok düşümü de `updatedAt`i yeniler: emin olunamayan gün için kayıt yazılmaz.
 */
function mayHaveChangedSince(
  medicine: Medicine,
  scheduledAt: Date,
  dayLogs: MedicineLog[],
  reminderTimeIds: Set<string>
): boolean {
  return (
    new Date(medicine.updatedAt).getTime() > scheduledAt.getTime() ||
    // Uyanma/uyku saati değişince hatırlatmalar yeni kimlikle üretilir, `updatedAt` yenilenmez
    dayLogs.some(log => log.medicineId === medicine.id && !reminderTimeIds.has(log.reminderTimeId))
  );
}

/**
 * Creates missed reminder logs for past reminders that have no action recorded.
 *
 * Bugünün yanında DÜN de denetlenir: 23:00'ten sonraki ya da geç ertelenen dozun yanıt süresi
 * gece yarısından sonra dolar ve o doz artık dünün dozudur.
 *
 * @param medicines - Array of medicines
 * @param reminderTimes - Array of reminder times
 * @param existingLogs - Array of existing medicine logs
 * @param now - Current date/time (allows for testing)
 * @param gracePeriodMinutes - Minutes after scheduled time before marking as missed
 * @param snoozes - Erteleme kayıtları; etkin erteleme varsa süre onun çalma anından sayılır
 * @returns Array of new MedicineLog entries with status 'missed'
 */
export function markMissedReminders(
  medicines: Medicine[],
  reminderTimes: ReminderTime[],
  existingLogs: MedicineLog[],
  now: Date = new Date(),
  gracePeriodMinutes: number = DEFAULT_GRACE_PERIOD_MINUTES,
  snoozes: Snooze[] = []
): MedicineLog[] {
  const missedLogs: MedicineLog[] = [];
  const today = getLocalDateKey(now);
  const reminderTimeIds = new Set(reminderTimes.map(rt => rt.id));

  // Map active medicines
  const activeMedicineMap = new Map<string, Medicine>(
    medicines.filter(m => m.isActive).map(m => [m.id, m])
  );

  // Doz (gün + hatırlatma) başına en son çalan etkin erteleme
  const lastSnoozeRing = new Map<string, number>();
  for (const snooze of snoozes) {
    const ringsAt = new Date(snooze.triggerTime).getTime();
    if (!snooze.isActive || Number.isNaN(ringsAt)) continue;
    const doseDay =
      getScheduledLocalDateKey(snooze.originalScheduledTime) ?? getLocalDateKey(new Date(ringsAt));
    const key = `${doseDay}|${snooze.reminderTimeId}`;
    lastSnoozeRing.set(key, Math.max(lastSnoozeRing.get(key) ?? ringsAt, ringsAt));
  }

  for (const date of [subDays(now, 1), now]) {
    const day = getLocalDateKey(date);
    // YEREL gün eşlemesi: önek karşılaştırması UTC-Z yazılmış 00:00–03:00 dozunu
    // önceki güne atıyor, alınmış doz için ikinci bir 'missed' log üretiyordu.
    const dayLogs = existingLogs.filter(log => isLogOnLocalDate(log, day));
    const loggedReminderIds = new Set(dayLogs.map(log => log.reminderTimeId));

    for (const reminderTime of reminderTimes) {
      const medicine = activeMedicineMap.get(reminderTime.medicineId);
      if (!medicine || !reminderTime.isEnabled || loggedReminderIds.has(reminderTime.id)) {
        continue;
      }

      // Klinik Doğruluk: İlaç o gün için planlanmamışsa (özel günler, aralıklı, döngü vb.) kaçırıldı sayma
      if (!isMedicineScheduledForDate(medicine, date)) {
        continue;
      }

      const [hours, minutes] = reminderTime.time.split(':').map(Number);
      const scheduledAt = new Date(date);
      scheduledAt.setHours(hours, minutes, 0, 0);

      if (day !== today && mayHaveChangedSince(medicine, scheduledAt, dayLogs, reminderTimeIds)) {
        continue;
      }

      // Only mark as missed if past grace period
      const graceDeadline = new Date(
        Math.max(scheduledAt.getTime(), lastSnoozeRing.get(`${day}|${reminderTime.id}`) ?? 0)
      );
      graceDeadline.setMinutes(graceDeadline.getMinutes() + gracePeriodMinutes);
      if (now < graceDeadline) {
        continue;
      }

      missedLogs.push({
        id: generateId(),
        medicineId: reminderTime.medicineId,
        reminderTimeId: reminderTime.id,
        scheduledTime: `${day}T${reminderTime.time}:00`,
        status: 'missed',
      });
    }
  }

  return missedLogs;
}
