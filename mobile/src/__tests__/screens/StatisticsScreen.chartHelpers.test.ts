/**
 * chartHelpers testleri (Sprint 15.4).
 */

import { findTopMissedTimes } from '../../screens/StatisticsScreen/chartHelpers';

describe('findTopMissedTimes', () => {
  // Dilim YEREL saattir; fixture yerel (ofsetsiz) biçimde. UTC-Z yazımının da yerel
  // saate düştüğü `domain/doseLogTimezone.test.ts`te sınanıyor.
  const logs = [
    { status: 'missed', scheduledTime: '2026-07-01T08:00:00' },
    { status: 'missed', scheduledTime: '2026-07-01T08:00:00' },
    { status: 'missed', scheduledTime: '2026-07-01T08:00:00' },
    { status: 'skipped', scheduledTime: '2026-07-01T20:00:00' },
    { status: 'skipped', scheduledTime: '2026-07-01T20:00:00' },
    { status: 'taken', scheduledTime: '2026-07-01T12:00:00' },
  ];

  it('groups by time slot', () => {
    const result = findTopMissedTimes(logs, 5);
    expect(result.find(r => r.time === '08:00')?.missedCount).toBe(3);
    expect(result.find(r => r.time === '20:00')?.missedCount).toBe(2);
  });

  it('filters out times with missed < 2', () => {
    const result = findTopMissedTimes(logs, 5);
    expect(result.find(r => r.time === '12:00')).toBeUndefined();
  });

  it('respects maxSuggestions limit', () => {
    const result = findTopMissedTimes(logs, 1);
    expect(result).toHaveLength(1);
  });

  it('returns empty for no logs', () => {
    expect(findTopMissedTimes([], 5)).toEqual([]);
  });
});
