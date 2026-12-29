/**
 * Bir günün hatırlatmaları ve kayıtları: TEK okuma yolu.
 *
 * Bugünün listesi, başka bir günün listesi ve hafta özeti ayrı ayrı hesaplanıyordu; özet, silinmiş
 * hatırlatmaların kayıtlarını da saydığı için şerit "1/2 alındı" derken kart "0/2" gösteriyordu.
 */
import { format } from 'date-fns';
import { resolveLocalDoseMoment } from '../../domain/doseLog';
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
 *
 * Bugün ve sonrası plandan okunur. Önceki günlerde KAYIT esastır: hatırlatmalar yalnız şimdiki
 * saatleri taşır, saati değişen ya da duraklatılan ilacın alınmış dozu plana bakınca kaybolurdu.
 * Kaydı olmayan planlı doz, o saatin o gün de var olduğu biliniyorsa eklenir: aynı saatin o güne
 * kadar bir kaydı vardır ya da ilaç o dozdan sonra değişmemiştir. Şimdiki planda olmayan bir saatte
 * kaydı bulunan ilacın saatleri değişmiştir; uyku düzeni ayarı bunu `updatedAt`i yenilemeden yapar.
 */
export function createDayReminderReader(
  medicines: Medicine[],
  reminderTimes: ReminderTime[],
  medicineLogs: MedicineLog[]
): (date: Date, now?: Date) => DayReminder[] {
  const logBySlot = new Map<string, MedicineLog>();
  const recordsByDay = new Map<string, DayReminder[]>();
  /** İlacın bir saatteki ilk kaydının günü. */
  const firstDayOf = new Map<string, string>();
  const movedMedicines = new Set<string>();
  const plannedSlots = new Set(
    reminderTimes.map(({ medicineId, time }) => `${medicineId} ${time}`)
  );
  const medicineById = new Map(medicines.map(medicine => [medicine.id, medicine]));
  for (const log of normalizeMedicineLogsBySlot(medicineLogs)) {
    logBySlot.set(buildMedicineLogSlotKey(log.reminderTimeId, log.scheduledTime), log);
    const medicine = medicineById.get(log.medicineId);
    const { dateKey, time } = resolveLocalDoseMoment(log.scheduledTime) ?? {};
    if (!medicine || !dateKey || !time) continue;

    const slot = `${medicine.id} ${time}`;
    const firstDay = firstDayOf.get(slot);
    if (!firstDay || dateKey < firstDay) firstDayOf.set(slot, dateKey);
    if (!plannedSlots.has(slot)) movedMedicines.add(medicine.id);
    if (log.status === 'pending') continue;
    const reminderTime = {
      id: log.reminderTimeId,
      medicineId: medicine.id,
      time,
      isEnabled: true,
    };
    const records = recordsByDay.get(dateKey) ?? [];
    recordsByDay.set(dateKey, [...records, { medicine, reminderTime, log }]);
  }
  const activeMedicines = medicines.filter(medicine => medicine.isActive);

  const readPlan = (date: Date, dateKey: string): DayReminder[] =>
    activeMedicines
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
      );

  const readHistory = (date: Date, dateKey: string): DayReminder[] => {
    const records = recordsByDay.get(dateKey) ?? [];
    const unmarked = readPlan(date, dateKey).filter(({ medicine, reminderTime: { time } }) => {
      const isRecorded = records.some(
        record => record.medicine.id === medicine.id && record.reminderTime.time === time
      );
      const firstDay = firstDayOf.get(`${medicine.id} ${time}`);
      const isKnown = firstDay
        ? firstDay <= dateKey
        : !movedMedicines.has(medicine.id) &&
          new Date(medicine.updatedAt) <= new Date(`${dateKey}T${time}:00`);
      return !isRecorded && isKnown;
    });
    return [...records, ...unmarked];
  };

  return (date, now = new Date()) => {
    const dateKey = format(date, 'yyyy-MM-dd');
    const isHistory = dateKey < format(now, 'yyyy-MM-dd');
    return (isHistory ? readHistory : readPlan)(date, dateKey).sort((a, b) =>
      a.reminderTime.time.localeCompare(b.reminderTime.time)
    );
  };
}
