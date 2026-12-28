/**
 * "Bu çalma HANGİ GÜNÜN dozu?" sorusunun TEK KAYNAĞI.
 *
 * 23:59'da çalan alarm çoğu zaman gece yarısından SONRA işlenir: JS geç başlar, kullanıcı 00:03'te
 * yanıtlar, erteleme 00:07'de çalar. Günü "şimdi"den türeten her karar o dozu bu akşamki henüz
 * gelmemiş dozla karıştırır: alarm "23 saat erken" diye reddedilir ya da bu akşamın dozu
 * alınmış/işlenmiş görünüp susar. Gün, çalmanın kendi planlanan zamanından okunur.
 */

import { getLocalDateKey, parseScheduledTime, toLocalSlotMinute } from './doseLog';

/**
 * Bir çalma ne kadar süre "hâlâ çalıyor" sayılır. `missedReminders.ts` içindeki varsayılan
 * toleransla AYNI: bu süreden sonra doz `missed` olarak kaydedilir.
 */
export const RINGING_WINDOW_MS = 60 * 60 * 1000;

/**
 * Bu süreye kadar eski bir çalma hâlâ kendi gününün dozudur: Gece Modu yinelemeleri asıl doz saatini
 * taşır ve en uzun ayarda (5 yineleme, 60 dk aralık, `nightRepeats.ts`) son bildirim 6 saat sonra
 * kalkar. Daha uzun OLMAMALI: ertesi sabah yeniden teslim edilen eski alarm ekranı açmamalıdır.
 */
const LATE_RING_WINDOW_MS = 6 * 60 * 60 * 1000;

/** Alarm, dozun saatinden en fazla bu kadar önce işlenebilir; daha erkeni sahte tetiklemedir. */
export const EARLY_RING_TOLERANCE_MS = 15 * 60 * 1000;

/** Bir çalmanın, bildirim verisinden ya da ekran parametrelerinden gelen zaman alanları. */
export interface AlarmRing {
  /** Bu çalmanın zamanı. Ertelemede erteleme anıdır. */
  scheduledTime?: string | null;
  /** Ertelemede ASIL dozun zamanı. Native yoldan gelen ertelemede bulunmayabilir. */
  originalScheduledTime?: string | null;
  isSnooze?: string | boolean | null;
}

const CLOCK_TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

function atClockTime(day: Date, clockTime?: string | null): Date | null {
  const match = CLOCK_TIME_RE.exec(clockTime ?? '');
  if (!match) return null;
  const slot = new Date(day);
  slot.setHours(Number(match[1]), Number(match[2]), 0, 0);
  return slot;
}

/** `anchor` gününün dozu; yalnız ertelemede, slot `anchor`dan ilerideyse bir önceki günün dozu. */
function resolveSlot(anchor: Date, clockTime: string | null | undefined, isSnooze: boolean): Date {
  const slot = atClockTime(anchor, clockTime);
  if (!slot) return anchor;
  // Erteleme dozundan ÖNCE çalamaz: 00:07'de çalan 23:59 ertelemesi dünün dozudur.
  if (isSnooze && slot.getTime() - anchor.getTime() > EARLY_RING_TOLERANCE_MS) {
    slot.setDate(slot.getDate() - 1);
  }
  return slot;
}

function isSnoozeRing(ring: AlarmRing): boolean {
  return ring.isSnooze === true || ring.isSnooze === 'true';
}

/**
 * Şu an işlenen çalmanın dozu. Saati bilinmeyen, `LATE_RING_WINDOW_MS`den eski ya da ileri tarihli
 * çalma dünü işaret edemez; "bugün" varsayılır.
 */
export function resolveRingingDoseAt(
  ring: AlarmRing,
  reminderTime: string | null | undefined,
  now: Date
): Date {
  const rangAt = parseScheduledTime(ring.scheduledTime);
  const lateMs = rangAt ? now.getTime() - rangAt.getTime() : NaN;
  if (!rangAt || !(lateMs >= -EARLY_RING_TOLERANCE_MS && lateMs <= LATE_RING_WINDOW_MS)) {
    return atClockTime(now, reminderTime) ?? now;
  }
  const anchor = (isSnoozeRing(ring) && parseScheduledTime(ring.originalScheduledTime)) || rangAt;
  return resolveSlot(anchor, reminderTime, isSnoozeRing(ring));
}

/**
 * Çalmanın ait olduğu dozun PLANLANAN anı; bilinmiyorsa `null`.
 *
 * Yukarıdaki kararların tersine "bugün"e ya da "şimdi"ye DÜŞMEZ: ekranda "planlanan saatten şu
 * kadar geçti" diye yazılan süre buradan hesaplanır ve uydurma bir zaman uydurma bir süre üretir.
 */
export function resolvePlannedDoseAt(
  ring: AlarmRing,
  reminderTime: string | null | undefined
): Date | null {
  const planned = parseScheduledTime(ring.originalScheduledTime);
  if (planned) return planned;
  const rangAt = parseScheduledTime(ring.scheduledTime);
  if (!rangAt || !isSnoozeRing(ring)) return rangAt;
  // Asıl zamanı taşımayan (native) erteleme: `rangAt` erteleme anıdır, doz saati hatırlatmadan gelir.
  return atClockTime(rangAt, reminderTime) && resolveSlot(rangAt, reminderTime, true);
}

interface DoseLogTimeInput extends AlarmRing {
  /** Hatırlatmanın "HH:mm" saati. */
  reminderTime?: string | null;
  now?: Date;
}

/**
 * Alarmdan (ekran ya da bildirim düğmesi) yazılan doz kaydının `scheduledTime` değeri
 * (`YYYY-MM-DDTHH:mm:00`, YEREL — store ve `missedReminders` ile aynı biçim).
 *
 * Gün, alarmın PLANLANDIĞI gündür: 23:55 alarmı 00:10'da yanıtlanınca kayıt "bugün"e yazılırsa
 * dünkü doz `missed` olur, bu akşamın dozu "alındı" görünür ve alarmı susar.
 *
 * Öncelik: `originalScheduledTime` → `scheduledTime` → bugün. Saat: hatırlatmanın kendi saati;
 * o da yoksa planlanan zamanın saati.
 */
export function resolveDoseLogTime(input: DoseLogTimeInput): string {
  const now = input.now ?? new Date();
  const planned =
    parseScheduledTime(input.originalScheduledTime) ?? parseScheduledTime(input.scheduledTime);

  // Geleceğe ait bir plan zamanı (saat ileri/geri alınmış cihaz vb.) gün için güvenilir değildir.
  const isPlannedDayUsable = !!planned && planned.getTime() <= now.getTime();
  const slot = resolveSlot(
    isPlannedDayUsable ? planned : now,
    input.reminderTime,
    isPlannedDayUsable && isSnoozeRing(input)
  );
  const clock = atClockTime(now, input.reminderTime) ?? planned ?? now;

  const hh = String(clock.getHours()).padStart(2, '0');
  const mm = String(clock.getMinutes()).padStart(2, '0');
  return `${getLocalDateKey(slot)}T${hh}:${mm}:00`;
}

/**
 * "Bu çalma yanıtlandı" işaretinin anahtarı (`HANDLED_ALARMS`).
 *
 * Gün, işleme günü DEĞİL çalmanın günüdür: 00:05'te yanıtlanan 23:59 alarmı ertesi akşamın
 * alarmını işaretlemez. Erteleme ayrı bir çalmadır: "Ertele"ye basılan alarmın işareti
 * ertelemeyi, ertelemenin işareti de sonraki ana alarmı susturmaz. Erteleme `snoozeId` ile değil
 * çalma dakikasıyla ayrılır: native yoldan gelen aynı çalma `snoozeId` taşımaz.
 */
export function buildHandledAlarmKey(
  ring: AlarmRing & { medicineId?: string | null; reminderTimeId?: string | null },
  now: Date = new Date()
): string {
  const dose = `${ring.medicineId || 'unknown'}-${ring.reminderTimeId || 'unknown'}`;
  if (isSnoozeRing(ring)) return `${dose}-snooze-${toLocalSlotMinute(ring.scheduledTime)}`;
  return `${dose}-${getLocalDateKey(parseScheduledTime(ring.scheduledTime) ?? now)}`;
}
