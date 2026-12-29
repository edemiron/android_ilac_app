/**
 * "Kutu" ekranının kararları: bir günün dozları hangi gözde, hangi durumda ve sırada ne var.
 * Saf işlevlerdir; saat dışarıdan verilir. Ekran yalnız çizer.
 *
 * Eşikler yeni değildir, uygulamanın var olan kurallarıdır: ±2 dk "şimdi", 45 dk erken alım
 * onayı (eski doz kartı), 60 dk "kaçtı" (`utils/missedReminders`).
 */
import { differenceInMinutes, format, isSameDay } from 'date-fns';
import { getScheduledLocalDateKey } from '../../domain/doseLog';
import type { Snooze } from '../../types';
import type { TimeSlotKey, TodayReminder } from './types';

const NOW_WINDOW_MINUTES = 2;
const EARLY_TAKE_MINUTES = 45;
const MISSED_AFTER_MINUTES = 60;

export type DoseState =
  | 'taken'
  | 'skipped'
  | 'missed'
  /** Önceki bir günün kaydı olmayan dozu: alınıp alınmadığı bilinmiyor. */
  | 'unmarked'
  | 'late'
  | 'now'
  | 'snoozed'
  | 'upcoming';

export interface DayDose {
  /** Hatırlatma + planlanan an: dünden kalan dozla bugünkü aynı kimliği taşımaz. */
  id: string;
  reminder: TodayReminder;
  slot: TimeSlotKey;
  /** Kayda yazılan yerel an: `YYYY-MM-DDTHH:mm:00`. */
  scheduledTime: string;
  plannedAt: Date;
  /** Beklenen an: ertelendiyse yeni çalma zamanı, değilse planlanan an. */
  dueAt: Date;
  state: DoseState;
}

export interface DaySlot {
  key: TimeSlotKey;
  doses: DayDose[];
  takenCount: number;
  /** Boş gözde `null`. */
  state: DoseState | null;
}

export const SLOT_KEYS: readonly TimeSlotKey[] = ['morning', 'noon', 'evening', 'night'];

/** Yanıt bekleyen durumlar; `missed` ve `unmarked` da işaretlenebilir ama sırada sayılmaz. */
const OPEN_STATES: ReadonlySet<DoseState> = new Set(['late', 'now', 'snoozed', 'upcoming']);

/** Birden çok dozun tek durumunda önce en çok dikkat isteyen yazılır. */
const SLOT_PRIORITY: readonly DoseState[] = [
  'missed',
  'late',
  'now',
  'snoozed',
  'unmarked',
  'upcoming',
];

/** Saati göze eşler: sabah <12, öğle <17, akşam <21, gece diğer. */
export function getTimeSlotKey(hour: number): TimeSlotKey {
  if (hour < 12) return 'morning';
  if (hour < 17) return 'noon';
  if (hour < 21) return 'evening';
  return 'night';
}

export const isOpenDose = (dose: DayDose): boolean => OPEN_STATES.has(dose.state);

/** "Aldım" ve "Atla" yalnız bu dozlarda gösterilir. */
export const isActionableDose = (dose: DayDose): boolean => isOpenDose(dose) || isOverdue(dose);

/** Vakti geçmiş ve yanıtsız kalmış doz. */
export const isOverdue = (dose: DayDose): boolean =>
  dose.state === 'missed' || dose.state === 'unmarked';

function resolveState(
  log: TodayReminder['log'],
  plannedAt: Date,
  dueAt: Date,
  now: Date
): DoseState {
  const isSnoozed = dueAt > plannedAt;
  if (log?.status === 'taken' || log?.status === 'skipped') return log.status;
  if (isSnoozed && dueAt > now) return 'snoozed';
  // Planlanan saate göre yazılmış "kaçtı" kaydı, yeni çalan ertelemeyi kapatmaz.
  if (log?.status === 'missed' && !isSnoozed) return 'missed';

  const minutesLate = differenceInMinutes(now, dueAt);
  if (minutesLate >= MISSED_AFTER_MINUTES) {
    // "Kaçtı" kaydı bugün ve dün için yazılır (`utils/missedReminders`). Önceki günde kayıt yoksa
    // uygulama o gün açılmamış ya da plan sonradan değişmiştir.
    return log?.status === 'missed' || isSameDay(plannedAt, now) ? 'missed' : 'unmarked';
  }
  if (minutesLate > NOW_WINDOW_MINUTES) return 'late';
  return minutesLate >= -NOW_WINDOW_MINUTES ? 'now' : 'upcoming';
}

/** Verilen günün hatırlatmalarını duruma çevirir. */
export function buildDayDoses(
  reminders: TodayReminder[],
  snoozes: Snooze[],
  date: Date,
  now: Date
): DayDose[] {
  const dateKey = format(date, 'yyyy-MM-dd');
  return reminders.map(reminder => {
    const { reminderTime, log } = reminder;
    const [hours, minutes] = reminderTime.time.split(':').map(Number);
    const plannedAt = new Date(date);
    plannedAt.setHours(hours, minutes, 0, 0);

    // Yeni erteleme eskisini kapatmaz; geçerli olan en geç çalacak olandır.
    const dueAt = snoozes
      .filter(
        item =>
          item.isActive &&
          item.reminderTimeId === reminderTime.id &&
          getScheduledLocalDateKey(item.originalScheduledTime) === dateKey
      )
      .map(item => new Date(item.triggerTime))
      // Bozuk tarih karşılaştırması false döner; o durumda planlanan an geçerlidir.
      .reduce((latest, triggerAt) => (triggerAt > latest ? triggerAt : latest), plannedAt);
    const state = resolveState(log, plannedAt, dueAt, now);
    const scheduledTime = `${dateKey}T${reminderTime.time}:00`;
    return {
      id: `${reminderTime.id}__${scheduledTime}`,
      reminder,
      slot: getTimeSlotKey(hours),
      scheduledTime,
      plannedAt,
      dueAt: state === 'missed' || state === 'unmarked' ? plannedAt : dueAt,
      state,
    };
  });
}

/** Bir gözün ya da günün tek durumu; boşsa `null`. */
function overallState(doses: DayDose[]): DoseState | null {
  if (doses.length === 0) return null;
  const waiting = SLOT_PRIORITY.find(state => doses.some(dose => dose.state === state));
  return waiting ?? (doses.every(dose => dose.state === 'taken') ? 'taken' : 'skipped');
}

/** Hafta şeridindeki bir günün özeti. */
export interface DaySummary {
  total: number;
  taken: number;
  skipped: number;
  missed: number;
  unmarked: number;
  state: DoseState | null;
}

export function summarizeDay(doses: DayDose[]): DaySummary {
  const count = (state: DoseState) => doses.filter(dose => dose.state === state).length;
  return {
    total: doses.length,
    taken: count('taken'),
    skipped: count('skipped'),
    missed: count('missed'),
    unmarked: count('unmarked'),
    state: overallState(doses),
  };
}

/** Dozları dört göze dağıtır; boş göz de listededir. */
export function buildDaySlots(doses: DayDose[]): DaySlot[] {
  return SLOT_KEYS.map(key => {
    const slotDoses = doses.filter(dose => dose.slot === key);
    return {
      key,
      doses: slotDoses,
      takenCount: slotDoses.filter(dose => dose.state === 'taken').length,
      state: overallState(slotDoses),
    };
  });
}

const minuteOf = (dose: DayDose) => Math.floor(dose.dueAt.getTime() / 60_000);

/** En erken dozlar. Yalnız aynı dakikadakiler birlikte işaretlenir, farklı saatler birleşmez. */
function earliestDoses(doses: DayDose[]): DayDose[] {
  const first = Math.min(...doses.map(minuteOf));
  return doses.filter(dose => minuteOf(dose) === first);
}

/** Vakti 45 dakikadan uzak doz onay ister. */
export const isEarlyTake = (dose: DayDose, now: Date): boolean =>
  dose.state === 'upcoming' && differenceInMinutes(dose.dueAt, now) > EARLY_TAKE_MINUTES;

/**
 * Yalnız çalmış doz ertelenir. Vakti gelmemiş dozda ana alarm yine çalar, zaten ertelenmiş
 * dozda ilk erteleme de çalar: ikisinde de telefon iki kez çalardı.
 */
export const canSnoozeDose = (dose: DayDose, now: Date): boolean =>
  dose.state === 'late' || (dose.state === 'now' && dose.dueAt <= now);

export type HeroView =
  /** İşaretlenecek doz(lar). `detour`: sıradaki doz değil, dokunulan gözün dozu. */
  | { kind: 'doses'; doses: DayDose[]; detour: boolean }
  /** Kullanıcının dokunduğu gözde işaretlenecek doz yok. */
  | { kind: 'slot'; slot: DaySlot }
  /** Sırada doz yok ya da başka bir gün açık. */
  | { kind: 'summary' };

/** Kutunun altında ne gösterileceği: önce dokunulan göz, sonra sıradaki doz, yoksa özet. */
export function resolveHero(options: {
  /** Bugün sıradaki olabilecek dozlar; başka gün açıksa boş verilir. */
  upNext: DayDose[];
  openSlot: DaySlot | undefined;
  /** Gelecek gün yalnız okunur. */
  readOnly: boolean;
}): HeroView {
  const { upNext, openSlot, readOnly } = options;
  const next = earliestDoses(upNext.filter(isOpenDose));
  if (openSlot) {
    const doses = earliestDoses(readOnly ? [] : openSlot.doses.filter(isActionableDose));
    return doses.length > 0
      ? { kind: 'doses', doses, detour: doses[0].id !== next[0]?.id }
      : { kind: 'slot', slot: openSlot };
  }
  return next.length > 0 ? { kind: 'doses', doses: next, detour: false } : { kind: 'summary' };
}
