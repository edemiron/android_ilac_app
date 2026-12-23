/**
 * IANA saat dilimi yardımcıları — `domain/timeZone.ts`.
 *
 * Jest'te `process.env.TZ` çalışma anında `Date`e yansımadığı için burada ENV'e güvenilmez:
 * hesap açıkça verilen IANA adıyla (`Intl.DateTimeFormat`) yapılır; sonuç makineden bağımsızdır.
 * Üç saat dilimi: UTC, Europe/Istanbul (+03, yaz saati yok), America/New_York (EST -5 / EDT -4).
 */

import {
  getDateKeyInTimeZone,
  getDeviceTimeZone,
  getZoneOffsetMinutes,
  getZonedParts,
  isValidTimeZone,
  normalizeTimeZone,
  zonedWallTimeToDate,
} from '../../domain/timeZone';

describe('geçerlilik', () => {
  it.each(['UTC', 'Europe/Istanbul', 'America/New_York', 'Asia/Tokyo'])('%s geçerli', zone => {
    expect(isValidTimeZone(zone)).toBe(true);
  });

  it.each([undefined, null, 42, '', '   ', 'Mars/Olympus', 'x'.repeat(65)])(
    'geçersiz değer reddedilir: %p',
    value => {
      expect(isValidTimeZone(value)).toBe(false);
      expect(normalizeTimeZone(value)).toBeNull();
    }
  );

  it('normalizeTimeZone boşlukları kırpar', () => {
    expect(normalizeTimeZone('  Europe/Istanbul ')).toBe('Europe/Istanbul');
  });

  it('cihaz saat dilimi geçerli bir ad ya da null', () => {
    const zone = getDeviceTimeZone();
    expect(zone === null || isValidTimeZone(zone)).toBe(true);
  });
});

describe('aynı an, farklı saat dilimlerinde duvar saati ve gün', () => {
  // 2026-12-20 02:30 UTC: İstanbul 05:30 (20), New York 21:30 (19 Aralık).
  const instant = new Date('2026-12-20T02:30:00.000Z');

  it.each([
    { zone: 'UTC', key: '2026-12-20', hour: 2 },
    { zone: 'Europe/Istanbul', key: '2026-12-20', hour: 5 },
    { zone: 'America/New_York', key: '2026-12-19', hour: 21 },
  ])('$zone → $key, saat $hour', ({ zone, key, hour }) => {
    expect(getDateKeyInTimeZone(instant, zone)).toBe(key);
    expect(getZonedParts(instant, zone)).toMatchObject({ minute: 30, hour });
  });

  it('gece yarısı 24 olarak değil 0 olarak döner', () => {
    const midnight = new Date('2026-12-19T21:00:00.000Z'); // İstanbul 00:00
    expect(getZonedParts(midnight, 'Europe/Istanbul')).toMatchObject({ day: 20, hour: 0 });
  });

  it('ay/yıl sınırı: UTC 31 Aralık 22:00 → İstanbul 1 Ocak', () => {
    const newYear = new Date('2026-12-31T22:00:00.000Z');
    expect(getDateKeyInTimeZone(newYear, 'Europe/Istanbul')).toBe('2027-01-01');
    expect(getDateKeyInTimeZone(newYear, 'America/New_York')).toBe('2026-12-31');
  });

  it('geçersiz saat dilimi / geçersiz tarih → null (çağıran cihaza düşer)', () => {
    expect(getDateKeyInTimeZone(instant, 'Mars/Olympus')).toBeNull();
    expect(getZoneOffsetMinutes(instant, 'Mars/Olympus')).toBeNull();
    expect(getDateKeyInTimeZone(new Date('geçersiz'), 'UTC')).toBeNull();
  });
});

describe('UTC ofseti', () => {
  it('UTC=0, İstanbul=+180 (yılın her günü), New York kışın -300 / yazın -240', () => {
    const winter = new Date('2026-12-20T12:00:00.000Z');
    const summer = new Date('2026-07-20T12:00:00.000Z');
    expect(getZoneOffsetMinutes(winter, 'UTC')).toBe(0);
    expect(getZoneOffsetMinutes(winter, 'Europe/Istanbul')).toBe(180);
    expect(getZoneOffsetMinutes(summer, 'Europe/Istanbul')).toBe(180);
    expect(getZoneOffsetMinutes(winter, 'America/New_York')).toBe(-300);
    expect(getZoneOffsetMinutes(summer, 'America/New_York')).toBe(-240);
  });

  it('milisaniyeli an ofseti bozmaz', () => {
    expect(getZoneOffsetMinutes(new Date('2026-12-20T12:00:00.999Z'), 'Europe/Istanbul')).toBe(180);
  });
});

describe('duvar saatinden ana çeviri (zonedWallTimeToDate)', () => {
  it.each([
    { zone: 'UTC', iso: '2026-12-20T08:00:00.000Z' },
    { zone: 'Europe/Istanbul', iso: '2026-12-20T05:00:00.000Z' },
    { zone: 'America/New_York', iso: '2026-12-20T13:00:00.000Z' },
  ])('$zone: 20 Aralık 08:00 → $iso', ({ zone, iso }) => {
    expect(zonedWallTimeToDate('2026-12-20', '08:00', zone)?.toISOString()).toBe(iso);
  });

  it('geri çevrim: an → duvar saati → aynı an (yaz saatinde de)', () => {
    const summer = zonedWallTimeToDate('2026-07-20', '08:00', 'America/New_York');
    expect(summer?.toISOString()).toBe('2026-07-20T12:00:00.000Z');
    expect(getZonedParts(summer as Date, 'America/New_York')).toMatchObject({ hour: 8, minute: 0 });
  });

  it('yaz saati geçişinde (var olmayan 02:30) ileri düşer, çökmez', () => {
    // 8 Mart 2026 New York 02:00 → 03:00; 02:30 var değildir.
    const gap = zonedWallTimeToDate('2026-03-08', '02:30', 'America/New_York');
    expect(gap).not.toBeNull();
    expect(getDateKeyInTimeZone(gap as Date, 'America/New_York')).toBe('2026-03-08');
  });

  it('geçersiz girdi → null', () => {
    expect(zonedWallTimeToDate('2026-12-20', '8:00', 'UTC')).toBeNull();
    expect(zonedWallTimeToDate('20-12-2026', '08:00', 'UTC')).toBeNull();
    expect(zonedWallTimeToDate('2026-12-20', '08:00', 'Mars/Olympus')).toBeNull();
  });
});
