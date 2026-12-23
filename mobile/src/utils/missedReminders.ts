/**
 * Missed Reminders Utility
 *
 * Marks medicine reminders as missed when scheduled time has passed
 * and no action (taken/skipped) was recorded.
 */
import { format } from 'date-fns';
import { generateId } from './idGenerator';
import { isMedicineScheduledForDate } from './timeCalculator';
import { Medicine, ReminderTime, MedicineLog } from '../types';
import { isLogOnLocalDate } from '../domain/doseLog';

/**
 * Default grace period in minutes.
 * Reminders are not marked as missed immediately - user has time to respond.
 */
const DEFAULT_GRACE_PERIOD_MINUTES = 60;

/**
 * Creates missed reminder logs for past reminders that have no action recorded.
 *
 * @param medicines - Array of medicines
 * @param reminderTimes - Array of reminder times
 * @param existingLogs - Array of existing medicine logs
 * @param now - Current date/time (allows for testing)
 * @param gracePeriodMinutes - Minutes after scheduled time before marking as missed
 * @returns Array of new MedicineLog entries with status 'missed'
 */
export function markMissedReminders(
  medicines: Medicine[],
  reminderTimes: ReminderTime[],
  existingLogs: MedicineLog[],
  now: Date = new Date(),
  gracePeriodMinutes: number = DEFAULT_GRACE_PERIOD_MINUTES
): MedicineLog[] {
  const missedLogs: MedicineLog[] = [];
  const today = format(now, 'yyyy-MM-dd');

  // Map active medicines
  const activeMedicineMap = new Map<string, Medicine>(
    medicines.filter(m => m.isActive).map(m => [m.id, m])
  );

  // Get today's logs by reminderTimeId for quick lookup
  const todayLogsByReminderId = new Map<string, MedicineLog>();
  // YEREL gün eşlemesi: önek karşılaştırması UTC-Z yazılmış 00:00–03:00 dozunu
  // önceki güne atıyor, alınmış doz için ikinci bir 'missed' log üretiyordu.
  existingLogs.forEach(log => {
    if (isLogOnLocalDate(log, today)) {
      todayLogsByReminderId.set(log.reminderTimeId, log);
    }
  });

  // Check each enabled reminder time
  for (const reminderTime of reminderTimes) {
    const medicine = activeMedicineMap.get(reminderTime.medicineId);
    // Skip if medicine is not active
    if (!medicine) {
      continue;
    }

    // Skip if reminder is disabled
    if (!reminderTime.isEnabled) {
      continue;
    }

    // Klinik Doğruluk: İlaç bugün için planlanmamışsa (özel günler, aralıklı, döngü vb.) kaçırıldı sayma
    if (!isMedicineScheduledForDate(medicine, now)) {
      continue;
    }

    // Skip if log already exists for today
    if (todayLogsByReminderId.has(reminderTime.id)) {
      continue;
    }

    // Parse scheduled time
    const [hours, minutes] = reminderTime.time.split(':').map(Number);
    const scheduledDateTime = new Date(now);
    scheduledDateTime.setHours(hours, minutes, 0, 0);

    // Calculate time with grace period
    const graceDeadline = new Date(scheduledDateTime);
    graceDeadline.setMinutes(graceDeadline.getMinutes() + gracePeriodMinutes);

    // Only mark as missed if past grace period
    if (now < graceDeadline) {
      continue;
    }

    // Create missed log
    const scheduledTimeISO = `${today}T${reminderTime.time}:00`;
    const missedLog: MedicineLog = {
      id: generateId(),
      medicineId: reminderTime.medicineId,
      reminderTimeId: reminderTime.id,
      scheduledTime: scheduledTimeISO,
      status: 'missed',
    };

    missedLogs.push(missedLog);
  }

  return missedLogs;
}
