/**
 * Rapor görünümünün hesabı. Oran `domain/adherence`ten gelir (tek kaynak); burada kayıtlar yalnız
 * döneme, vakte, haftaya ve ilaca göre ayrılır.
 */
import { endOfDay, format, startOfDay, subDays } from 'date-fns';
import { summarizeAdherence } from '../../domain/adherence';
import { resolveLocalDoseMoment } from '../../domain/doseLog';
import { normalizeMedicineLogsBySlot } from '../../stores/helpers/medicineLogs';
import type { Medicine, MedicineLog } from '../../types';
import { getTimeSlotKey, SLOT_KEYS } from '../HomeScreen/dayBox';
import type { TimeSlotKey } from '../HomeScreen/types';

export const REPORT_DAYS = [7, 30, 90] as const;
export type ReportDays = (typeof REPORT_DAYS)[number];

/** Bir vaktin "en çok kaçan" sayılması için en az kaçış; tek kaçış örüntü değildir. */
const MIN_MISSED_FOR_WEAKEST = 2;

export type Share = ReturnType<typeof summarizeAdherence>;

export interface AdherenceReport extends Share {
  /** Önceki eşit dönemle puan farkı. O dönem baştan sona kullanılmadıysa `null`. */
  change: number | null;
  /** Yalnız kaydı olan vakitler. */
  slots: { key: TimeSlotKey; share: Share }[];
  weakestSlot: TimeSlotKey | null;
  /** 7 günde her gün, daha uzun dönemde her hafta bir sütun; en eskisi başta. */
  columns: { start: Date; end: Date; rate: number | null }[];
  /** En düşük orandan başlar; bu dönemde kaydı olmayan ilaç sonda. */
  medicines: { medicine: Medicine; share: Share }[];
}

/** Bugün dahil son `days` gün, gün sınırlarına hizalı. */
export const reportRange = (days: ReportDays, now: Date) => ({
  start: startOfDay(subDays(now, days - 1)),
  end: endOfDay(now),
});

const dayKey = (date: Date) => format(date, 'yyyy-MM-dd');

export function buildReport(
  medicines: Medicine[],
  medicineLogs: MedicineLog[],
  days: ReportDays,
  now: Date
): AdherenceReport {
  const dated = normalizeMedicineLogsBySlot(medicineLogs).flatMap(log => {
    const moment = resolveLocalDoseMoment(log.scheduledTime);
    return moment ? [{ ...log, day: moment.dateKey, hour: parseInt(moment.time ?? '0', 10) }] : [];
  });
  const between = (start: Date, end: Date) => {
    const [from, to] = [dayKey(start), dayKey(end)];
    return dated.filter(({ day }) => day >= from && day <= to);
  };

  const { start, end } = reportRange(days, now);
  const logs = between(start, end);
  const total = summarizeAdherence(logs);

  const previousStart = subDays(start, days);
  const previous = summarizeAdherence(between(previousStart, subDays(start, 1)));
  const usedWholePrevious = dated.some(({ day }) => day <= dayKey(previousStart));

  const slots = SLOT_KEYS.map(key => ({
    key,
    share: summarizeAdherence(logs.filter(({ hour }) => getTimeSlotKey(hour) === key)),
  })).filter(({ share }) => share.hasData);
  const [worst, second] = [...slots].sort((a, b) => b.share.missed - a.share.missed);
  const isWeakest =
    worst?.share.missed >= MIN_MISSED_FOR_WEAKEST &&
    worst.share.missed > (second?.share.missed ?? 0);

  const [count, span] = days === 7 ? [7, 1] : days === 30 ? [4, 7] : [12, 7];
  const columns = Array.from({ length: count }, (_unused, index) => {
    const columnEnd = subDays(now, (count - 1 - index) * span);
    const columnStart = subDays(columnEnd, span - 1);
    return {
      start: columnStart,
      end: columnEnd,
      rate: summarizeAdherence(between(columnStart, columnEnd)).rate,
    };
  });

  return {
    ...total,
    change:
      total.rate !== null && previous.rate !== null && usedWholePrevious
        ? total.rate - previous.rate
        : null,
    slots,
    weakestSlot: isWeakest ? worst.key : null,
    columns,
    medicines: medicines
      .map(medicine => ({
        medicine,
        share: summarizeAdherence(logs.filter(log => log.medicineId === medicine.id)),
      }))
      .filter(({ medicine, share }) => medicine.isActive || share.hasData)
      // Kaydı olmayan ilacın oranı yoktur; %100'ün de altına, listenin sonuna iner.
      .sort((a, b) => (a.share.rate ?? 101) - (b.share.rate ?? 101)),
  };
}
