/**
 * Bir günün hatırlatmaları ve kayıtları: TEK okuma yolu.
 *
 * Bugünün listesi, başka bir günün listesi ve hafta özeti ayrı ayrı hesaplanıyordu; özet, silinmiş
 * hatırlatmaların kayıtlarını da saydığı için şerit "1/2 alındı" derken kart "0/2" gösteriyordu.
 */
import { format } from 'date-fns';
import { isMedicineScheduledForDate } from '../../utils/timeCalculator';
import type { Medicine, MedicineLog, ReminderTime } from '../../types';
import { buildMedicineLogSlotKey, normalizeMedicineLogsBySlot } from './medicineLogs';

export interface DayReminder {
  medicine: Medicine;
  reminderTime: ReminderTime;
  log?: MedicineLog;
}

/**
 * Kayıtlar bir kez dizinlenir; dönen işlev istenen her gün için saate göre sıralı liste verir.
 * Slot anahtarı YEREL günü ve dakikayı taşır, UTC yazılmış kayıt da doğru güne düşer.
 */
export function createDayReminderReader(
  medicines: Medicine[],
  reminderTimes: ReminderTime[],
  medicineLogs: MedicineLog[]
): (date: Date) => DayReminder[] {
  const logBySlot = new Map(
    normalizeMedicineLogsBySlot(medicineLogs).map(log => [
      buildMedicineLogSlotKey(log.reminderTimeId, log.scheduledTime),
      log,
    ])
  );
  const activeMedicines = medicines.filter(medicine => medicine.isActive);

  return date => {
    const dateKey = format(date, 'yyyy-MM-dd');
    return activeMedicines
      .filter(medicine => isMedicineScheduledForDate(medicine, date))
      .flatMap(medicine =>
        reminderTimes
          .filter(time => time.medicineId === medicine.id && time.isEnabled)
          .map(reminderTime => ({
            medicine,
            reminderTime,
            log: logBySlot.get(
              buildMedicineLogSlotKey(reminderTime.id, `${dateKey}T${reminderTime.time}:00`)
            ),
          }))
      )
      .sort((a, b) => a.reminderTime.time.localeCompare(b.reminderTime.time));
  };
}
