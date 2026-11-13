/**
 * Doz basina erteleme sayisi (helpers/snoozes.ts).
 *
 * Erteleme kayitlari gecicidir; "bu doz kac kez ertelendi" bilgisi doz
 * kaydedilirken sayilip `doseSnoozeCounts` haritasinda saklanir.
 */

import {
  buildDoseSnoozeKey,
  countSnoozesForDose,
  recordDoseSnoozeCount,
} from '../../stores/helpers/snoozes';

// Yerel saatle kurulur: gun anahtari YEREL gune gore hesaplaniyor.
const at = (day: number, hour: number, minute = 0) =>
  new Date(2026, 10, day, hour, minute, 0, 0).toISOString();

const snooze = (overrides: Record<string, unknown> = {}) => ({
  id: 's-1',
  medicineId: 'med-1',
  reminderTimeId: 'rt-1',
  originalScheduledTime: at(13, 8),
  createdAt: at(13, 8, 1),
  snoozeCount: 1,
  isActive: true,
  ...overrides,
});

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
});

describe('countSnoozesForDose', () => {
  it('ayni hatirlatmanin ayni gunku ertelemelerini sayar', () => {
    const snoozes = [
      snooze({ id: 'a', snoozeCount: 1 }),
      snooze({ id: 'b', snoozeCount: 2, createdAt: at(13, 8, 6) }),
    ];
    expect(countSnoozesForDose(snoozes, 'med-1', 'rt-1', at(13, 8))).toBe(2);
  });

  it('pasiflestirilmis ertelemeyi de sayar (doz cozumlenince pasif olur)', () => {
    expect(countSnoozesForDose([snooze({ isActive: false })], 'med-1', 'rt-1', at(13, 8))).toBe(1);
  });

  it('onceki ertelemeler temizlenmis olsa da en buyuk snoozeCount esas alinir', () => {
    // Yalnizca ucuncu erteleme kaydi kalmis.
    expect(countSnoozesForDose([snooze({ snoozeCount: 3 })], 'med-1', 'rt-1', at(13, 8))).toBe(3);
  });

  it('baska ilacin, baska saatin ya da baska gunun ertelemesini saymaz', () => {
    const snoozes = [
      snooze({ medicineId: 'med-2' }),
      snooze({ reminderTimeId: 'rt-2' }),
      snooze({ createdAt: at(12, 8, 1), originalScheduledTime: at(12, 8) }),
    ];
    expect(countSnoozesForDose(snoozes, 'med-1', 'rt-1', at(13, 8))).toBe(0);
  });

  it('createdAt yoksa originalScheduledTime gunune bakar', () => {
    expect(
      countSnoozesForDose([snooze({ createdAt: undefined })], 'med-1', 'rt-1', at(13, 8))
    ).toBe(1);
  });

  it('erteleme yoksa ya da doz zamani bozuksa 0', () => {
    expect(countSnoozesForDose([], 'med-1', 'rt-1', at(13, 8))).toBe(0);
    expect(countSnoozesForDose([snooze()], 'med-1', 'rt-1', 'bozuk')).toBe(0);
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
