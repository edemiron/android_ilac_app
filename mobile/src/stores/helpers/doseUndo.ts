/**
 * Bugün ekranındaki "Geri al" için saf yardımcılar.
 *
 * Geri alınabilir doz, süresi dolana kadar telefondan ÇIKMAZ: sunucu, doz kaydı buluta yazıldığı
 * an bakıcıya bildirim gönderir (`onMedicineLogCreated`) ve doz kayıtlarının silme kaydı yoktur;
 * bir kez yüklenen kayıt başka telefondan geri gelirdi. Bu yüzden kayıt geri çağrılmaz, bekletilir.
 */
import { getLocalDateKey, parseScheduledTime } from '../../domain/doseLog';
import type { MedicineLog, Snooze } from '../../types';
import { normalizeMedicineLogsBySlot } from './medicineLogs';
import { parseSnoozeTriggerTime } from './reschedule';

export interface UndoableDose {
  log: MedicineLog;
  /** Yeni kaydın yerine geçtiği kayıt ("kaçtı" ya da "atlandı"). */
  replacedLog?: MedicineLog;
  /** Stoktan gerçekten düşen adet. */
  stockTaken: number;
  /** İşaretlenince kapatılan ertelemeler. */
  snoozes: Snooze[];
  markedAt: number;
}

/**
 * Geri alınan dozun durumu:
 * `rings` yeniden bekliyor ve bugün çalacak, `silent` bekliyor ama bugün bir daha çalmayacak,
 * `restored` önceki durumuna (kaçtı, atlandı, geçmiş gün) döndü.
 */
export type UndoOutcome = 'rings' | 'silent' | 'restored';

/** Süre içinde kaçan alarm, geri alındıktan bu kadar sonra çalar. */
const RING_AGAIN_DELAY_MS = 5_000;

/** Buluta yüklenecek kayıtlar: bekleyenler hariç. */
export function withoutUndoableLogs(
  logs: MedicineLog[],
  undoable: ReadonlyArray<UndoableDose>
): MedicineLog[] {
  if (undoable.length === 0) return logs;
  const held = new Set(undoable.map(dose => dose.log.id));
  return logs.filter(entry => !held.has(entry.id));
}

/** Bekleyen kayıtları çıkarır, yerine geçtikleri kayıtları geri koyar. */
export function restoreMedicineLogs(
  logs: MedicineLog[],
  undoable: ReadonlyArray<UndoableDose>
): MedicineLog[] {
  return normalizeMedicineLogsBySlot([
    ...withoutUndoableLogs(logs, undoable),
    ...undoable.flatMap(dose => dose.replacedLog ?? []),
  ]);
}

export interface AlarmRestorePlan {
  outcome: UndoOutcome;
  /** Yeniden etkinleşen erteleme kayıtları. */
  snoozes: Snooze[];
  /** Bunlardan bildirimi yeniden kurulacak olanlar. */
  toSchedule: Snooze[];
}

/**
 * Doz geri alınınca hangi alarmlar geri gelmeli?
 *
 * Çalma anı bekleme süresine denk gelen alarm iptal edilmiş ve hiç çalmamıştır; hemen çalar.
 * Dozun kendi saatinin alarmı bu durumda `createLateRing` ile erteleme olarak kurulur: ana alarm
 * artık yalnız yarına kurulabilir.
 *
 * Gece Modu'nda çalmış alarm birkaç kez yinelenir (`repeatsAfter`; gündüz boştur) ve doz
 * işaretlenince kalan yinelemeler de silinir. Geri alınan doz bunların ilkinde yeniden çalar.
 */
export function planAlarmRestore(
  dose: UndoableDose,
  now: Date,
  createLateRing: (triggerTime: Date) => Snooze,
  repeatsAfter: (rangAt: Date) => Date[]
): AlarmRestorePlan {
  const ringAgainAt = new Date(now.getTime() + RING_AGAIN_DELAY_MS);
  const rangWhileHeld = (time: Date) =>
    time.getTime() > dose.markedAt && time.getTime() <= ringAgainAt.getTime();

  const snoozes: Snooze[] = [];
  const toSchedule: Snooze[] = [];
  for (const snooze of dose.snoozes) {
    const ringsAt = parseSnoozeTriggerTime(snooze.triggerTime);
    const restored =
      ringsAt && rangWhileHeld(ringsAt)
        ? { ...snooze, triggerTime: ringAgainAt.toISOString() }
        : snooze;
    snoozes.push(restored);
    if (ringsAt && ringsAt.getTime() > dose.markedAt) toSchedule.push(restored);
  }

  const plannedAt = parseScheduledTime(dose.log.scheduledTime);
  if (dose.replacedLog) return { outcome: 'restored', snoozes, toSchedule };

  const ringLate = (time: Date) => {
    const lateRing = createLateRing(time);
    snoozes.push(lateRing);
    toSchedule.push(lateRing);
  };
  if (plannedAt && rangWhileHeld(plannedAt)) ringLate(ringAgainAt);
  if (toSchedule.length === 0) {
    // Yinelemeler son kurulan alarma aittir: erteleme, öncekilerin yinelemelerini siler.
    const lastRang = dose.snoozes
      .map(snooze => parseSnoozeTriggerTime(snooze.triggerTime))
      .reduce((last, time) => (time && (!last || time > last) ? time : last), plannedAt);
    const nextRepeat =
      lastRang && lastRang.getTime() <= dose.markedAt
        ? repeatsAfter(lastRang).find(time => time.getTime() > dose.markedAt)
        : undefined;
    if (nextRepeat) ringLate(nextRepeat > ringAgainAt ? nextRepeat : ringAgainAt);
  }
  if (toSchedule.length > 0 || (plannedAt && plannedAt.getTime() > now.getTime())) {
    return { outcome: 'rings', snoozes, toSchedule };
  }
  const isToday = !!plannedAt && getLocalDateKey(plannedAt) === getLocalDateKey(now);
  return { outcome: isToday ? 'silent' : 'restored', snoozes, toSchedule };
}

/** Birlikte geri alınan dozlar için tek sonuç: en temkinli olanı. */
export function mergeUndoOutcomes(outcomes: UndoOutcome[]): UndoOutcome {
  if (outcomes.includes('silent')) return 'silent';
  return outcomes.includes('restored') ? 'restored' : 'rings';
}
