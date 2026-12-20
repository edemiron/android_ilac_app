/**
 * Bakıcı doz kayıtlarının GÜN bilgisi — yazım ve hasta tarafı okuma (tek kaynak).
 *
 * ── Sorun ────────────────────────────────────────────────────────────────────
 * Bakıcının "Hasta aldı" kaydı (`caregiverService.logMedicineTakenByCaregiver`)
 * `scheduledTime`a yalnız `HH:mm` yazıyor, `reminderTimeId` ve (bakıcı ekranından)
 * `medicineId` yazmıyordu. Hastanın cihazında böyle bir kayıt hiçbir güne ve doza
 * eşlenemiyordu: Ana ekranda doz "bekliyor" kalıyor, istatistikte görünmüyordu
 * (hasta uygulaması o an kapalıysa köprü de yerel kayıt üretmiyordu).
 *
 * ── Yazım (bakıcı cihazı) ────────────────────────────────────────────────────
 * `scheduledTime` artık GÜNLÜ, ofsetsiz yerel metin (`yyyy-MM-ddTHH:mm:00`), varsa
 * `reminderTimeId` ve `medicineId` de yazılır. Gün, `takenAt` ile AYNI andan 12 saat
 * kuralıyla (`completeScheduledTime`) türetilir: 00:05'te onaylanan 23:30 dozu dünündür.
 *
 * Yeni alan EKLENMEDİ (ör. saat dilimi): kurallar izin veriyor ama eski hasta sürümleri
 * buluttaki kaydı bilinen alanlara indirip (`normalizeCloudMedicineLog`) farklı görünce
 * `setDoc` ile YENİDEN YAZIYOR; bu hem yeni alanı siler hem de `createdAtServer`
 * sunucu damgasını düz metne çevirir (K3 bütünlük kaydı bozulur). Var olan alanlarla
 * kalan kayıt eski sürümlerde içerik olarak aynı göründüğü için yeniden yazılmaz.
 * (Hastanın saat dilimi bu kayda DEĞİL `users/{uid}.timeZone` belgesine yazılır —
 * `services/userTimeZoneSync.ts`; bakıcı ekranları kayıtları `frame` ile o saat diliminde çözer.)
 *
 * ── Okuma (hasta cihazı) ─────────────────────────────────────────────────────
 * Gün, bakıcının yazdığı günden DEĞİL `takenAt` ANINDAN, hastanın kendi saat diliminde
 * aynı kuralla türetilir (`resolvePatientDoseTime`). Aynı saat diliminde sonuç bakıcının
 * yazdığıyla birebir aynıdır; farklı saat diliminde (bakıcı yurt dışında) hastanın günü
 * çıkar. Eski günsüz `HH:mm` kayıtlar da aynı yoldan çözülür — migrasyon yok, bulut
 * kaydı DEĞİŞMEZ; çözümleme yalnız hastanın yerel kopyasındadır ve bu kopyalar buluta
 * geri yazılmaz (bkz. `firestoreSync.syncMedicineLogsToCloud`).
 */

import type { Medicine, MedicineLog, ReminderTime } from '../types';
import {
  type DoseFrame,
  completeScheduledTime,
  getDoseWallClockTime,
  parseScheduledTime,
  resolvePatientDoseTime,
} from './doseLog';

/** Bakıcı kaydının ayırt edici `source` değeri (firestore.rules bu değere bağlı). */
export const CAREGIVER_ACTION_SOURCE = 'caregiver_action';

export function isCaregiverActionLog(log: { source?: string | null } | null | undefined): boolean {
  return log?.source === CAREGIVER_ACTION_SOURCE;
}

/**
 * Bakıcı kaydının `scheduledTime` ve `takenAt` alanları — ikisi de AYNI andan.
 *
 * Saat bilgisi yoksa (`''`) metin aynen yazılır: uydurma bir saat, hiçbir hatırlatmaya
 * ait olmayan "alındı" kaydı olarak istatistiğe girerdi. Günlü metin verilirse de gün
 * 12 saat kuralıyla yeniden türetilir: hasta tarafı günü `takenAt`tan bu kuralla
 * çıkardığı için yazılan gün ile okunan gün aynı saat diliminde hep aynı kalır.
 * `frame` YALNIZ testler içindir (bakıcının saat dilimini taklit eder; bkz. `DoseFrame`).
 */
export function buildCaregiverTakenFields(
  doseTime: string | null | undefined,
  now: Date = new Date(),
  frame?: DoseFrame
): { scheduledTime: string; takenAt: string } {
  const time = getDoseWallClockTime(doseTime, frame);
  return {
    scheduledTime: time
      ? completeScheduledTime(time, null, now, frame)
      : String(doseTime ?? '').trim(),
    takenAt: now.toISOString(),
  };
}

/** Kayıt alanlarından hastanın ilacını ve hatırlatmasını bulmaya yetecek kısım. */
export interface CaregiverDoseRecord {
  medicineId?: string | null;
  medicineName?: string | null;
  reminderTimeId?: string | null;
  scheduledTime?: string | null;
}

export interface ResolvedCaregiverDose {
  medicine?: Medicine;
  reminderTime?: ReminderTime;
  /** Hastanın saat diliminde günlü planlanan zaman; çıkarılamazsa `null`. */
  scheduledTime: string | null;
}

function normalizeName(value?: string | null): string {
  return (value || '').trim().toLocaleLowerCase('tr-TR');
}

/**
 * Bakıcı kaydını / uzak hatırlatmayı hastanın ilacına, hatırlatmasına ve GÜNLÜ planlanan
 * zamanına çözer.
 *
 * Eşleme önceliği: `reminderTimeId` → `medicineId` → ilaç adı (eski kayıtlar `medicineId`
 * yazmıyordu). Hatırlatma kimliği yoksa aynı ilacın aynı duvar saatindeki hatırlatması.
 * `anchor`: kaydın onay/gönderim ANI (`takenAt` / `createdAt`). `frame`: günün hangi saat
 * diliminde türetileceği — hasta uygulamasında varsayılan (cihaz), bakıcı ekranlarında
 * hastanın IANA saat dilimi (bkz. `DoseFrame`).
 */
export function resolveCaregiverDoseForPatient(
  record: CaregiverDoseRecord,
  medicines: ReadonlyArray<Medicine>,
  reminderTimes: ReadonlyArray<ReminderTime>,
  anchor: Date | null,
  frame?: DoseFrame
): ResolvedCaregiverDose {
  const byId = record.reminderTimeId
    ? reminderTimes.find(rt => rt.id === record.reminderTimeId)
    : undefined;

  let medicine: Medicine | undefined;
  if (byId) medicine = medicines.find(m => m.id === byId.medicineId);
  if (!medicine && record.medicineId) {
    medicine = medicines.find(m => m.id === record.medicineId);
  }
  if (!medicine && record.medicineName) {
    const name = normalizeName(record.medicineName);
    medicine = medicines.find(m => normalizeName(m.name) === name);
  }

  const wallTime = getDoseWallClockTime(record.scheduledTime, frame);
  const reminderTime =
    byId ??
    (medicine && wallTime
      ? reminderTimes.find(rt => rt.medicineId === medicine.id && rt.time === wallTime)
      : undefined);

  return {
    medicine,
    reminderTime,
    scheduledTime: resolvePatientDoseTime(record.scheduledTime, reminderTime?.time, anchor, frame),
  };
}

/**
 * Hastanın yerel kopyasındaki bir bakıcı kaydını hastanın gününe/dozuna çözer.
 *
 * Bakıcı kaydı değilse ya da gün çıkarılamıyorsa kayıt AYNEN döner. Sonuç idempotent:
 * çözülmüş kayıt yeniden çözülünce aynı kalır (saat korunur, gün `takenAt`tan gelir).
 * `reminderTimeId`/`medicineId` yalnız bulunabildiyse doldurulur.
 */
export function projectCaregiverLogForPatient(
  log: MedicineLog,
  medicines: ReadonlyArray<Medicine>,
  reminderTimes: ReadonlyArray<ReminderTime>,
  frame?: DoseFrame
): MedicineLog {
  if (!isCaregiverActionLog(log)) return log;

  const anchor = parseScheduledTime(log.takenAt) ?? parseScheduledTime(log.createdAtServer);
  const resolved = resolveCaregiverDoseForPatient(log, medicines, reminderTimes, anchor, frame);
  if (!resolved.scheduledTime) return log;

  const reminderTimeId = log.reminderTimeId || resolved.reminderTime?.id;
  const medicineId = log.medicineId || resolved.medicine?.id || '';
  if (
    resolved.scheduledTime === log.scheduledTime &&
    reminderTimeId === log.reminderTimeId &&
    medicineId === log.medicineId
  ) {
    return log;
  }

  const projected: MedicineLog = { ...log, scheduledTime: resolved.scheduledTime, medicineId };
  if (reminderTimeId) projected.reminderTimeId = reminderTimeId;
  return projected;
}

/** Listedeki tüm bakıcı kayıtlarını çözer (bkz. `projectCaregiverLogForPatient`). */
export function projectCaregiverLogs(
  logs: ReadonlyArray<MedicineLog>,
  medicines: ReadonlyArray<Medicine>,
  reminderTimes: ReadonlyArray<ReminderTime>,
  frame?: DoseFrame
): MedicineLog[] {
  return logs.map(log => projectCaregiverLogForPatient(log, medicines, reminderTimes, frame));
}
