/**
 * Doz basina erteleme sayisi (helpers/snoozes.ts).
 *
 * Erteleme hakki ve istatistik notu ayni haritadan (`doseSnoozeCounts`) okunur.
 */

import {
  buildDoseSnoozeKey,
  getDoseSnoozeCount,
  recordDoseSnoozeCount,
} from '../../stores/helpers/snoozes';

// Yerel saatle kurulur: gun anahtari YEREL gune gore hesaplaniyor.
const at = (day: number, hour: number, minute = 0) =>
  new Date(2026, 10, day, hour, minute, 0, 0).toISOString();

describe('buildDoseSnoozeKey', () => {
  it('hatirlatma + YEREL gun anahtari uretir', () => {
    expect(buildDoseSnoozeKey('rt-1', at(13, 8))).toBe('rt-1|2026-11-13');
  });

  it('saat dilimsiz yerel bicimi de ayni gune dusurur (AlarmScreen bicimi)', () => {
    expect(buildDoseSnoozeKey('rt-1', '2026-11-13T08:00:00')).toBe('rt-1|2026-11-13');
  });

  it('ayristirilamayan zaman ya da bos kimlik icin null', () => {
    expect(buildDoseSnoozeKey('rt-1', 'bozuk')).toBeNull();
    expect(buildDoseSnoozeKey('', at(13, 8))).toBeNull();
  });

  it('test alarmi gercek doz degildir, sayilmaz', () => {
    expect(buildDoseSnoozeKey('test-reminder', at(13, 8))).toBeNull();
  });
});

describe('getDoseSnoozeCount', () => {
  const counts = { 'rt-1|2026-11-13': 2 };

  it('dozun gunune gore okur; baska saat ya da baska gun karismaz', () => {
    expect(getDoseSnoozeCount(counts, 'rt-1', '2026-11-13T08:00:00')).toBe(2);
    expect(getDoseSnoozeCount(counts, 'rt-2', '2026-11-13T08:00:00')).toBe(0);
    expect(getDoseSnoozeCount(counts, 'rt-1', '2026-11-14T08:00:00')).toBe(0);
  });

  it('bildirimin tasidigi sayiyla buyuk olan gecerlidir', () => {
    expect(getDoseSnoozeCount(counts, 'rt-1', at(13, 8), '3')).toBe(3);
    expect(getDoseSnoozeCount(counts, 'rt-1', at(13, 8), 1)).toBe(2);
    expect(getDoseSnoozeCount(undefined, 'rt-1', at(13, 8), 'bozuk')).toBe(0);
  });
});

describe('recordDoseSnoozeCount', () => {
  it('girdiyi degistirmeden yeni harita dondurur', () => {
    const before = { 'rt-1|2026-11-12': 1 };
    const after = recordDoseSnoozeCount(before, 'rt-1|2026-11-13', 2);

    expect(after).toEqual({ 'rt-1|2026-11-12': 1, 'rt-1|2026-11-13': 2 });
    expect(before).toEqual({ 'rt-1|2026-11-12': 1 });
  });

  it('ayni dozun sayisini gunceller', () => {
    expect(recordDoseSnoozeCount({ k: 1 }, 'k', 3)).toEqual({ k: 3 });
  });

  it('sinir asilinca EN ESKI kayitlari budar', () => {
    let counts: Record<string, number> = {};
    for (const key of ['a', 'b', 'c']) counts = recordDoseSnoozeCount(counts, key, 1, 2);
    expect(Object.keys(counts)).toEqual(['b', 'c']);
  });

  it('tanimsiz haritayla da calisir (eski kalici durum)', () => {
    expect(recordDoseSnoozeCount(undefined, 'k', 1)).toEqual({ k: 1 });
  });
});
