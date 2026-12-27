import { Medicine, MedicineInstruction, ReminderTime } from '../types';
import {
  format,
  parse,
  addMinutes,
  differenceInMinutes,
  differenceInCalendarDays,
  startOfDay,
  addDays,
} from 'date-fns';
import { getLocalDateKey, parseEndDateLocalDay } from '../domain/doseLog';

interface TimeCalculatorOptions {
  wakeUpTime: string; // "HH:mm"
  sleepTime: string; // "HH:mm"
  frequency: number; // Günde kaç kez
  instruction?: MedicineInstruction;
}

/**
 * İlaç kullanım saatlerini otomatik hesaplar
 * Uyanık olunan süreyi eşit aralıklara böler
 */
export function calculateMedicineTimes(
  medicineId: string,
  options: TimeCalculatorOptions
): Omit<ReminderTime, 'notificationId'>[] {
  const { wakeUpTime, sleepTime, frequency, instruction } = options;

  // Saat stringlerini Date objesine çevir (bugünün tarihi ile)
  const today = new Date();
  const baseDate = format(today, 'yyyy-MM-dd');

  const wakeUp = parse(`${baseDate} ${wakeUpTime}`, 'yyyy-MM-dd HH:mm', new Date());
  let sleep = parse(`${baseDate} ${sleepTime}`, 'yyyy-MM-dd HH:mm', new Date());

  // Eğer yatma saati uyanma saatinden küçükse, ertesi gün demektir
  if (sleep <= wakeUp) {
    sleep = addMinutes(sleep, 24 * 60);
  }

  // Uyanık kalınan toplam dakika
  const totalAwakeMinutes = differenceInMinutes(sleep, wakeUp);

  // Özel durumları kontrol et
  const times: Omit<ReminderTime, 'notificationId'>[] = [];

  if (frequency === 1) {
    // Günde 1 kez - talimata göre belirle
    const time = getSingleDoseTime(wakeUpTime, sleepTime, instruction);
    times.push({
      id: `${medicineId}_0`,
      medicineId,
      time,
      isEnabled: true,
    });
  } else {
    // Birden fazla doz - eşit aralıklara böl
    const intervalMinutes = Math.floor(totalAwakeMinutes / frequency);

    // İlk dozu biraz gecikmeli başlat (uyanır uyanmaz değil)
    const firstDoseOffset = instruction === 'empty_stomach' ? 0 : 30;

    for (let i = 0; i < frequency; i++) {
      const minutesFromWakeUp = firstDoseOffset + i * intervalMinutes;
      const doseTime = addMinutes(wakeUp, minutesFromWakeUp);

      // Son dozun yatma saatinden en az 30 dk önce olmasını sağla
      const sleepBuffer = 30;
      const maxTime = addMinutes(sleep, -sleepBuffer);

      const finalTime = doseTime > maxTime ? maxTime : doseTime;

      times.push({
        id: `${medicineId}_${i}`,
        medicineId,
        time: format(finalTime, 'HH:mm'),
        isEnabled: true,
      });
    }
  }

  // Zamanları sırala
  times.sort((a, b) => a.time.localeCompare(b.time));

  return times;
}

/**
 * Günde tek doz için optimal zamanı belirler
 */
function getSingleDoseTime(
  wakeUpTime: string,
  sleepTime: string,
  instruction?: MedicineInstruction
): string {
  const today = new Date();
  const baseDate = format(today, 'yyyy-MM-dd');
  const wakeUp = parse(`${baseDate} ${wakeUpTime}`, 'yyyy-MM-dd HH:mm', new Date());
  let sleep = parse(`${baseDate} ${sleepTime}`, 'yyyy-MM-dd HH:mm', new Date());
  // Yatış gece yarısını geçiyorsa ertesi gündür; yoksa "günün ortası" sabaha karşıya düşer.
  if (sleep <= wakeUp) {
    sleep = addMinutes(sleep, 24 * 60);
  }

  switch (instruction) {
    case 'empty_stomach':
      // Sabah kalkar kalkmaz
      return wakeUpTime;

    case 'before_meal':
      // Kahvaltıdan 30 dk önce (uyanmadan 30 dk sonra varsayılan kahvaltı)
      return format(addMinutes(wakeUp, 30), 'HH:mm');

    case 'after_meal':
      // Kahvaltıdan sonra
      return format(addMinutes(wakeUp, 90), 'HH:mm');

    case 'with_meal':
      // Kahvaltı saati
      return format(addMinutes(wakeUp, 60), 'HH:mm');

    case 'before_sleep':
      // Yatmadan 30 dk önce
      return format(addMinutes(sleep, -30), 'HH:mm');

    case 'any_time':
    default: {
      // Günün ortası
      const midpoint = differenceInMinutes(sleep, wakeUp) / 2;
      return format(addMinutes(wakeUp, midpoint), 'HH:mm');
    }
  }
}

/**
 * Saati okunabilir formata çevirir (24 saat formatı, yerel saat dilimine duyarlı)
 */
export function formatTimeDisplay(time?: string | null): string {
  if (!time) return '';
  const trimmed = time.trim();
  if (!trimmed) return '';

  // Zaten HH:mm formatında ise (veya testlerdeki gibi boşluklu formatı koru)
  if (/^\d{1,2}:\d{2}$/.test(trimmed)) {
    return time;
  }
  if (/^\d{1,2}:\d{2}:\d{2}$/.test(trimmed)) {
    return trimmed.slice(0, 5);
  }

  // ISO / UTC tarih stringi ise
  if (trimmed.includes('T') || trimmed.includes('-') || trimmed.includes('/')) {
    const parsed = new Date(trimmed);
    if (!isNaN(parsed.getTime())) {
      const h = String(parsed.getHours()).padStart(2, '0');
      const m = String(parsed.getMinutes()).padStart(2, '0');
      return `${h}:${m}`;
    }
  }

  return time;
}

/**
 * Bir sonraki hatırlatma zamanını bulur
 */
export function getNextReminderTime(times: ReminderTime[]): ReminderTime | null {
  const now = new Date();
  const currentTime = format(now, 'HH:mm');

  // Bugün için henüz geçmemiş en yakın zamanı bul
  const upcomingToday = times
    .filter(t => t.isEnabled && t.time > currentTime)
    .sort((a, b) => a.time.localeCompare(b.time));

  if (upcomingToday.length > 0) {
    return upcomingToday[0];
  }

  // Bugün kalan yoksa yarın için ilk zamanı döndür
  const enabledTimes = times.filter(t => t.isEnabled).sort((a, b) => a.time.localeCompare(b.time));

  return enabledTimes.length > 0 ? enabledTimes[0] : null;
}

/**
 * Talimat metnini dile göre çevirir
 */
export function getInstructionText(
  instruction?: MedicineInstruction,
  language: string = 'tr'
): string {
  const translationsTr: Record<MedicineInstruction, string> = {
    before_meal: 'Yemekten önce',
    after_meal: 'Yemekten sonra',
    with_meal: 'Yemekle birlikte',
    empty_stomach: 'Aç karnına',
    before_sleep: 'Yatmadan önce',
    any_time: 'Herhangi bir zaman',
  };

  const translationsEn: Record<MedicineInstruction, string> = {
    before_meal: 'Before meal',
    after_meal: 'After meal',
    with_meal: 'With meal',
    empty_stomach: 'Empty stomach',
    before_sleep: 'Before sleep',
    any_time: 'Any time',
  };

  const translations = language === 'tr' ? translationsTr : translationsEn;
  const notSpecified = language === 'tr' ? 'Belirtilmemiş' : 'Not specified';

  return instruction ? translations[instruction] : notSpecified;
}

/**
 * `durationDays` günlük bir kürün `endDate` değeri (YEREL gün anahtarı).
 *
 * `isMedicineScheduledForDate` bitiş gününü KAPSAR (`targetDay > endDay` ise dışarıda), yani
 * bitiş günü de bir doz günüdür. Bugün başlayan 7 günlük kür bugün + 6'da biter; bugün + 7
 * yazmak 8 doz günü üretir (antibiyotikte fazladan bir gün ilaç).
 */
export function getCourseEndDateKey(durationDays: number, from: Date = new Date()): string {
  return getLocalDateKey(addDays(from, Math.max(durationDays, 1) - 1));
}

/**
 * Verilen ilacın hedef tarihte alınıp alınmayacağını gelişmiş zamanlama kurallarına göre belirler.
 */
export function isMedicineScheduledForDate(
  medicine: Medicine,
  targetDate: Date = new Date()
): boolean {
  if (!medicine.isActive) return false;

  const targetDay = startOfDay(targetDate);
  const startDay = startOfDay(new Date(medicine.startDate || medicine.createdAt || new Date()));

  // 1. Hedef tarih başlama tarihinden önceyse false
  if (targetDay < startDay) return false;

  // 2. Tedavi bitiş tarihi (endDate) kontrolü: hedef gün bitiş tarihinden sonraysa false.
  // Ayrıştırılamayan endDate yok sayılır: alarmı susturmaktansa çalmaya devam etmek güvenlidir.
  const endDay = parseEndDateLocalDay(medicine.endDate);
  if (endDay && targetDay > endDay) return false;

  const scheduleType = medicine.scheduleType || 'daily';

  switch (scheduleType) {
    case 'specific_days': {
      // specificDays örn: [1, 3, 5] (Pazartesi, Çarşamba, Cuma)
      // JS getDay(): 0=Pazar, 1=Pazartesi, ..., 6=Cumartesi
      if (!medicine.specificDays || medicine.specificDays.length === 0) return true;
      return medicine.specificDays.includes(targetDate.getDay());
    }

    case 'interval_days': {
      // intervalDays örn: 2 (2 günde bir)
      const interval =
        medicine.intervalDays && medicine.intervalDays > 0 ? medicine.intervalDays : 1;
      const diff = Math.abs(differenceInCalendarDays(targetDay, startDay));
      return diff % interval === 0;
    }

    case 'cycle': {
      // cycleDaysOn (örn: 21) + cycleDaysOff (örn: 7)
      const daysOn = medicine.cycleDaysOn && medicine.cycleDaysOn > 0 ? medicine.cycleDaysOn : 21;
      const daysOff =
        medicine.cycleDaysOff !== undefined && medicine.cycleDaysOff >= 0
          ? medicine.cycleDaysOff
          : 7;
      const cycleLength = daysOn + daysOff;
      if (cycleLength <= 0) return true;

      const diff = Math.abs(differenceInCalendarDays(targetDay, startDay));
      const positionInCycle = diff % cycleLength;
      return positionInCycle < daysOn;
    }

    case 'daily':
    default:
      return true;
  }
}
