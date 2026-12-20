/**
 * HomeScreen helpers testleri — getRelativeTimeText pure helper.
 *
 * Test stratejisi: fonksiyon herhangi bir "now" ile calisiyor; biz
 * Time-aware kontrolleri yapmak yerine fonksiyonun dondurdugu text
 * pattern'i (dk/once, h/ago, dk/sonra) veya flag (isPast/isNow) uzerinden
 * kontrol ediyoruz. System saatinden bagimsiz.
 */

import {
  getRelativeTimeText,
  getTimeSlotKey,
  groupRemindersBySlot,
} from '../../screens/HomeScreen/helpers';
import type { TodayReminder } from '../../screens/HomeScreen/types';
import type { MedicineLog } from '../../types';

describe('getRelativeTimeText', () => {
  it('returns "Alindi" for taken log (TR)', () => {
    const result = getRelativeTimeText('04:00', 'tr', { status: 'taken' } as MedicineLog);
    expect(result.text).toBe('Alındı');
    expect(result.isPast).toBe(false);
  });

  it('returns "Taken" for taken log (EN)', () => {
    const result = getRelativeTimeText('04:00', 'en', { status: 'taken' } as MedicineLog);
    expect(result.text).toBe('Taken');
  });

  it('returns "Atlandi" for skipped log (TR)', () => {
    const result = getRelativeTimeText('04:00', 'tr', { status: 'skipped' } as MedicineLog);
    expect(result.text).toBe('Atlandı');
  });

  it('returns "Skipped" for skipped log (EN)', () => {
    const result = getRelativeTimeText('04:00', 'en', { status: 'skipped' } as MedicineLog);
    expect(result.text).toBe('Skipped');
  });

  // Sabit referans saati: 12:00
  const fixedNoon = new Date(2026, 7, 26, 12, 0, 0);

  it('returns isPast=true for past times', () => {
    const result = getRelativeTimeText('08:00', 'tr', undefined, fixedNoon);
    expect(result.isPast).toBe(true);
  });

  it('returns text matching dk/once or h/ago for past (TR)', () => {
    const result = getRelativeTimeText('08:00', 'tr', undefined, fixedNoon);
    expect(result.text).toMatch(/dk önce|saat önce/);
  });

  it('returns text matching past pattern (EN)', () => {
    const result = getRelativeTimeText('08:00', 'en', undefined, fixedNoon);
    expect(result.text).toMatch(/min ago|h ago/);
  });

  it('returns isPast=false for future times', () => {
    const result = getRelativeTimeText('18:00', 'tr', undefined, fixedNoon);
    expect(result.isPast).toBe(false);
  });

  it('returns future text pattern (TR)', () => {
    const result = getRelativeTimeText('18:00', 'tr', undefined, fixedNoon);
    expect(result.text).toMatch(/dk sonra|saat sonra/);
  });

  it('returns future text pattern (EN)', () => {
    const result = getRelativeTimeText('18:00', 'en', undefined, fixedNoon);
    expect(result.text).toMatch(/in \d+ min|in \d+h/);
  });

  it('returns isNow for current window (time rounded to nearest 2 min)', () => {
    const result = getRelativeTimeText('12:01', 'tr', undefined, fixedNoon);
    expect(result.isNow).toBe(true);
  });

  it('result contains minutesDiff field with numeric value', () => {
    const result = getRelativeTimeText('04:00', 'en');
    expect(typeof result.minutesDiff).toBe('number');
  });
});

describe('getTimeSlotKey', () => {
  it('dilim sınırlarını doğru eşler', () => {
    expect(getTimeSlotKey(0)).toBe('morning');
    expect(getTimeSlotKey(8)).toBe('morning');
    expect(getTimeSlotKey(11)).toBe('morning');
    expect(getTimeSlotKey(12)).toBe('noon');
    expect(getTimeSlotKey(16)).toBe('noon');
    expect(getTimeSlotKey(17)).toBe('evening');
    expect(getTimeSlotKey(20)).toBe('evening');
    expect(getTimeSlotKey(21)).toBe('night');
    expect(getTimeSlotKey(23)).toBe('night');
  });
});

describe('groupRemindersBySlot', () => {
  const make = (id: string, time: string) =>
    ({ reminderTime: { id, time }, medicine: { id: 'm-' + id } }) as unknown as TodayReminder;

  it('08:00 / 14:30 / 21:00 dozlarını Sabah, Öğle ve Gece dilimlerine koyar (Sabah boş görünmez)', () => {
    const slots = groupRemindersBySlot(
      [make('a', '08:00'), make('b', '14:30'), make('c', '21:00')],
      'tr'
    );
    expect(slots.map(s => [s.key, s.items.length])).toEqual([
      ['morning', 1],
      ['noon', 1],
      ['evening', 0],
      ['night', 1],
    ]);
    expect(slots[0].label).toBe('Sabah');
  });

  it('İngilizce etiket üretir', () => {
    expect(groupRemindersBySlot([], 'en').map(s => s.label)).toEqual([
      'Morning',
      'Noon',
      'Evening',
      'Night',
    ]);
  });
});
