import { isWithinInterval } from 'date-fns';
import { buildStatsDateRange } from '../../../screens/StatisticsScreen/chartHelpers';

describe('buildStatsDateRange', () => {
  // 21 Aralık 2026, 10:00 — yerel saat
  const now = new Date(2026, 11, 21, 10, 0, 0);

  it('bugun daha ileri bir saate planli (erken alinmis) doz aralikta kalir', () => {
    const range = buildStatsDateRange('weekly', now);
    const earlyTaken = new Date(2026, 11, 21, 22, 0, 0);
    expect(isWithinInterval(earlyTaken, range)).toBe(true);
  });

  it('ilk gunun sabah dozu kesilmez (haftalik 7 gun, aylik 30 gun)', () => {
    const weekly = buildStatsDateRange('weekly', now);
    expect(isWithinInterval(new Date(2026, 11, 15, 6, 0, 0), weekly)).toBe(true);
    expect(isWithinInterval(new Date(2026, 11, 14, 23, 59, 0), weekly)).toBe(false);

    const monthly = buildStatsDateRange('monthly', now);
    expect(isWithinInterval(new Date(2026, 10, 22, 0, 30, 0), monthly)).toBe(true);
    expect(isWithinInterval(new Date(2026, 10, 21, 23, 59, 0), monthly)).toBe(false);
  });

  it('baslangic gun basi, bitis gun sonudur', () => {
    const { start, end } = buildStatsDateRange('weekly', now);
    expect(start.getHours()).toBe(0);
    expect(end.getHours()).toBe(23);
    expect(end.getMinutes()).toBe(59);
  });
});
