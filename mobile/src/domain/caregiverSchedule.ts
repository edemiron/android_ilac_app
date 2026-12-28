/**
 * Bakıcı tarafında hastanın "bugünün dozları".
 *
 * Kural hastanın Ana Sayfası ile AYNI (`medicineStore.getTodayReminders`): etkin ilaç,
 * o gün planlı (`isMedicineScheduledForDate`) ve açık hatırlatma. Süzülmezse haftalık bir
 * ilaç bakıcıya her gün "Bekliyor" görünür ve bakıcı yanlış gün hatırlatma gönderebilir.
 */

import type { Medicine, ReminderTime } from '../types';
import { isMedicineScheduledForDate } from '../utils/timeCalculator';
import { endDateToLocalDateKey, getDateKeyInFrame } from './doseLog';

/**
 * İlacın hastanın saat dilimindeki başlangıç günü. Tarih yoksa ya da bozuksa hastanın
 * bugünü: cihazın günü alınsaydı ilerideki bir saat dilimindeki bakıcıda doz gizlenirdi.
 */
function getPatientStartDay(
  medicine: Medicine,
  todayKey: string,
  patientTimeZone: string | null
): string {
  const start = new Date(medicine.startDate || medicine.createdAt);
  return Number.isNaN(start.getTime()) ? todayKey : getDateKeyInFrame(start, patientTimeZone);
}

/** `todayKey` (hastanın günü, `yyyy-MM-dd`) için alınacak dozların hatırlatma saatleri. */
export function selectDueReminderTimes<T extends Pick<ReminderTime, 'medicineId'>>(
  medicines: Medicine[],
  reminderTimes: (T & Partial<Pick<ReminderTime, 'isEnabled'>>)[],
  todayKey: string,
  patientTimeZone: string | null
): T[] {
  const today = new Date(`${todayKey}T00:00:00`);
  const dueMedicineIds = new Set(
    medicines
      .filter(medicine =>
        isMedicineScheduledForDate(
          {
            ...medicine,
            // Alanı taşımayan eski kayıt gizlenmez: eksik doz göstermek, göstermemekten güvenlidir.
            isActive: medicine.isActive !== false,
            startDate: `${getPatientStartDay(medicine, todayKey, patientTimeZone)}T00:00:00`,
            endDate: endDateToLocalDateKey(medicine.endDate, patientTimeZone) ?? undefined,
          },
          today
        )
      )
      .map(medicine => medicine.id)
  );
  return reminderTimes.filter(rt => dueMedicineIds.has(rt.medicineId) && rt.isEnabled !== false);
}
