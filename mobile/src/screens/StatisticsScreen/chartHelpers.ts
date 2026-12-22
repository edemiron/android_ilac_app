/**
 * StatisticsScreen — chart data helpers.
 *
 * Sprint 15.4: useMemo pure logic helpers modulu. I/O bagimliligi
 * olmadan unit test edilebilir.
 */

import { startOfDay, endOfDay, subDays } from 'date-fns';
import { resolveLocalDoseMoment } from '../../domain/doseLog';

export type Period = 'weekly' | 'monthly';

/**
 * Istatistik donemi — GUN SINIRLARINA hizali.
 *
 * Eskiden `end = new Date()` ve `start = subDays(end, N)` idi: (1) bugun daha ILERI
 * bir saate planli ama ERKEN ALINMIS doz (`scheduledTime` gelecekte) araligin
 * disinda kaliyor, gunluk ozete giriyor fakat genel ozete/ilac analizine girmiyordu
 * (Karne basligi "henuz alinan yok, %0" derken gun ozeti "3 dozdan 3 alindi" diyordu);
 * (2) ilk gunun sabah dozlari "simdiki saat" oncesinde kaldigi icin kesiliyordu.
 */
export function buildStatsDateRange(
  period: Period,
  now: Date = new Date()
): { start: Date; end: Date } {
  const days = period === 'weekly' ? 6 : 29;
  return { start: startOfDay(subDays(now, days)), end: endOfDay(now) };
}

/**
 * Suggestions builder — en sik missed zaman dilimlerini tespit eder.
 * maxSuggestions default 2.
 */
export function findTopMissedTimes(
  logs: Array<{ status: string; scheduledTime: string }>,
  maxSuggestions = 2
): Array<{ time: string; missedCount: number }> {
  const timeStats: Record<string, { missed: number; total: number }> = {};

  for (const log of logs) {
    // YEREL saat — `split('T')` UTC-Z kayıtta 08:00 dozunu 05:00 diliminde gösteriyordu.
    const time = resolveLocalDoseMoment(log.scheduledTime)?.time || '';
    if (!time) continue;
    if (!timeStats[time]) {
      timeStats[time] = { missed: 0, total: 0 };
    }
    timeStats[time].total++;
    if (log.status === 'missed' || log.status === 'skipped') {
      timeStats[time].missed++;
    }
  }

  return Object.entries(timeStats)
    .filter(([_, stats]) => stats.missed >= 2)
    .sort((a, b) => b[1].missed - a[1].missed)
    .slice(0, maxSuggestions)
    .map(([time, stats]) => ({ time, missedCount: stats.missed }));
}
