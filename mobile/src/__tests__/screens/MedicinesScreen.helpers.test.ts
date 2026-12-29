/** İlaçlarım ekranının saf yardımcıları: doz metni ve son kullanma durumu. */
import { addDays } from 'date-fns';
import { decodeDosage, getExpiryStatus } from '../../screens/MedicinesScreen/helpers';

describe('decodeDosage', () => {
  it('decodes unicode escapes', () => {
    expect(decodeDosage('kapsu00fcl')).toBe('kapsül');
  });

  it('handles empty string', () => {
    expect(decodeDosage('')).toBe('');
  });

  it('handles undefined', () => {
    expect(decodeDosage(undefined)).toBe('');
  });

  it('preserves ASCII', () => {
    expect(decodeDosage('500mg')).toBe('500mg');
  });

  it('handles multiple escapes', () => {
    expect(decodeDosage('AüBçC')).toBe('AüBçC');
  });
});

describe('getExpiryStatus', () => {
  it('returns "unknown" for missing expiry', () => {
    expect(getExpiryStatus(undefined)).toBe('unknown');
  });

  it('returns "ok" for dates far in future', () => {
    const future = new Date();
    future.setFullYear(future.getFullYear() + 5);
    expect(getExpiryStatus(future.toISOString())).toBe('ok');
  });

  it('returns "expiring" within reminder window', () => {
    const soon = new Date();
    soon.setDate(soon.getDate() + 5);
    expect(getExpiryStatus(soon.toISOString(), 7)).toBe('expiring');
  });

  it('returns "expired" for past dates', () => {
    const past = new Date();
    past.setDate(past.getDate() - 1);
    expect(getExpiryStatus(past.toISOString())).toBe('expired');
  });

  it('gün sayısı kayıtlı değilse formun varsayılanı olan 30 gün geçerlidir', () => {
    const inDays = (days: number) => addDays(new Date(), days).toISOString();
    expect(getExpiryStatus(inDays(30))).toBe('expiring');
    expect(getExpiryStatus(inDays(31))).toBe('ok');
  });

  it('returns "unknown" for invalid date', () => {
    expect(getExpiryStatus('not-a-date')).toBe('unknown');
  });

  describe('gün sınırları takvim günüyle sayılır, saatten etkilenmez', () => {
    afterEach(() => jest.useRealTimers());

    // Bugün 22 Aralık 2026, hatırlatma 7 gün önce.
    const boundaries = [
      ['2026-12-21', 'expired'],
      ['2026-12-22', 'expiring'],
      ['2026-12-29', 'expiring'],
      ['2026-12-30', 'ok'],
    ] as const;
    const clocks = [
      [0, 30],
      [9, 0],
      [23, 30],
    ] as const;

    it.each(clocks.flatMap(([h, m]) => boundaries.map(b => [h, m, ...b] as const)))(
      'saat %i:%i, son kullanma %s → %s',
      (hour, minute, expiryDate, status) => {
        jest.useFakeTimers().setSystemTime(new Date(2026, 11, 22, hour, minute));
        expect(getExpiryStatus(expiryDate, 7)).toBe(status);
      }
    );
  });
});
