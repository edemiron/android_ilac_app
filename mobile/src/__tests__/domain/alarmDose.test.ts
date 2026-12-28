import {
  buildHandledAlarmKey,
  resolveDoseLogTime,
  resolvePlannedDoseAt,
  resolveRingingDoseAt,
} from '../../domain/alarmDose';

const at = (day: number, hh: number, mm: number, ss = 0) => new Date(2026, 10, day, hh, mm, ss);
const iso = (day: number, hh: number, mm: number) => at(day, hh, mm).toISOString();

describe('resolveRingingDoseAt — çalan alarm hangi günün dozu?', () => {
  it('gün içinde çalan alarm bugünün dozudur', () => {
    const ring = { scheduledTime: iso(12, 8, 0) };
    expect(resolveRingingDoseAt(ring, '08:00', at(12, 8, 0, 5))).toEqual(at(12, 8, 0));
  });

  it('gece yarısını geçen 23:59 alarmı dünün dozudur (ISO ve epoch-ms)', () => {
    const expected = at(12, 23, 59);
    for (const scheduledTime of [iso(12, 23, 59), String(expected.getTime())]) {
      expect(resolveRingingDoseAt({ scheduledTime }, '23:59', at(13, 0, 0, 5))).toEqual(expected);
    }
  });

  it('gece yarısını geçen erteleme dünün dozudur (asıl zaman bilinse de bilinmese de)', () => {
    const now = at(13, 0, 7, 3);
    const ring = { scheduledTime: iso(13, 0, 7), isSnooze: 'true' };
    expect(resolveRingingDoseAt(ring, '23:59', now)).toEqual(at(12, 23, 59));
    expect(
      resolveRingingDoseAt({ ...ring, originalScheduledTime: iso(12, 23, 59) }, '23:59', now)
    ).toEqual(at(12, 23, 59));
  });

  it('00:00 dozu saniyeler erken işlenirse de yeni günündür', () => {
    const ring = { scheduledTime: iso(13, 0, 0) };
    expect(resolveRingingDoseAt(ring, '00:00', at(12, 23, 59, 59))).toEqual(at(13, 0, 0));
  });

  it('saatler sonra dokunulan gece yinelemesi de dünün dozudur', () => {
    const ring = { scheduledTime: iso(12, 23, 59) };
    for (const now of [at(13, 1, 0), at(13, 2, 30), at(13, 5, 59)]) {
      expect(resolveRingingDoseAt(ring, '23:59', now)).toEqual(at(12, 23, 59));
    }
  });

  it('eski, saati bozuk ya da ileri tarihli çalma dünü işaret edemez', () => {
    const now = at(13, 9, 0);
    for (const scheduledTime of [iso(12, 23, 59), iso(14, 23, 59), 'bozuk', '', undefined]) {
      expect(resolveRingingDoseAt({ scheduledTime }, '23:59', now)).toEqual(at(13, 23, 59));
    }
  });

  it('hatırlatma saati bilinmiyorsa çalmanın kendi zamanı kullanılır', () => {
    const ring = { scheduledTime: iso(12, 23, 59) };
    expect(resolveRingingDoseAt(ring, undefined, at(13, 0, 1))).toEqual(at(12, 23, 59));
  });
});

describe('resolveDoseLogTime — gece yarısını geçen erteleme', () => {
  it('asıl zaman taşınmamışsa da dünkü doza yazılır', () => {
    expect(
      resolveDoseLogTime({
        scheduledTime: iso(13, 0, 7),
        isSnooze: true,
        reminderTime: '23:59',
        now: at(13, 0, 8),
      })
    ).toBe('2026-11-12T23:59:00');
  });

  it('ana alarmda gün kaydırılmaz (saati sonradan ileri alınan doz)', () => {
    expect(
      resolveDoseLogTime({
        scheduledTime: iso(12, 6, 0),
        reminderTime: '20:00',
        now: at(12, 6, 1),
      })
    ).toBe('2026-11-12T20:00:00');
  });
});

describe('buildHandledAlarmKey', () => {
  const dose = { medicineId: 'm', reminderTimeId: 'r' };

  it('gece yarısından sonra yanıtlanan alarm ertesi akşamın alarmını işaretlemez', () => {
    const answered = buildHandledAlarmKey(
      { ...dose, scheduledTime: iso(12, 23, 59) },
      at(13, 0, 5)
    );
    const nextEvening = buildHandledAlarmKey(
      { ...dose, scheduledTime: iso(13, 23, 59) },
      at(13, 23, 59)
    );
    expect(answered).toBe('m-r-2026-11-12');
    expect(nextEvening).not.toBe(answered);
  });

  it('erteleme ile ana alarm birbirini işaretlemez', () => {
    const main = buildHandledAlarmKey({ ...dose, scheduledTime: iso(13, 23, 59) });
    const snooze = { ...dose, scheduledTime: iso(13, 0, 7), isSnooze: 'true' };
    expect(buildHandledAlarmKey(snooze)).not.toBe(main);
    expect(buildHandledAlarmKey(snooze)).not.toBe(
      buildHandledAlarmKey({ ...snooze, scheduledTime: iso(13, 0, 12) })
    );
  });

  it('aynı erteleme bildirimden (ISO) ve native yoldan (epoch-ms) aynı anahtarı üretir', () => {
    // Native yol `snoozeId` taşımaz; ayrışsaydı yanıtlanan erteleme uygulama açılınca yeniden çalardı.
    const fromNotification = {
      ...dose,
      snoozeId: 'bg-1',
      scheduledTime: iso(13, 0, 7),
      isSnooze: 'true',
    };
    const fromNative = {
      ...dose,
      scheduledTime: String(at(13, 0, 7).getTime()),
      isSnooze: 'true',
    };
    expect(buildHandledAlarmKey(fromNative)).toBe(buildHandledAlarmKey(fromNotification));
  });

  it('zaman yoksa bugünün gününü kullanır', () => {
    expect(buildHandledAlarmKey(dose, at(13, 9, 0))).toBe('m-r-2026-11-13');
  });
});

describe('resolvePlannedDoseAt — dozun planlanan anı', () => {
  it('ISO, yerel ve epoch-ms zamanı aynı ana çevirir', () => {
    const expected = at(12, 8, 0);
    for (const scheduledTime of [
      iso(12, 8, 0),
      '2026-11-12T08:00:00',
      String(expected.getTime()),
    ]) {
      expect(resolvePlannedDoseAt({ scheduledTime }, '08:00')).toEqual(expected);
    }
  });

  it('zaman yoksa ya da bozuksa uydurmaz', () => {
    expect(resolvePlannedDoseAt({}, '08:00')).toBeNull();
    expect(resolvePlannedDoseAt({ scheduledTime: 'bozuk' }, '08:00')).toBeNull();
  });

  it('ertelemede asıl dozun zamanını verir', () => {
    const ring = { scheduledTime: iso(13, 0, 7), isSnooze: 'true' };
    expect(
      resolvePlannedDoseAt({ ...ring, originalScheduledTime: iso(12, 23, 59) }, '23:59')
    ).toEqual(at(12, 23, 59));
    // Native yol asıl zamanı taşımaz: dozun saati hatırlatmadan bulunur.
    expect(resolvePlannedDoseAt(ring, '23:59')).toEqual(at(12, 23, 59));
  });

  it('ertelemenin asıl saati bulunamıyorsa erteleme anını doz saati saymaz', () => {
    const ring = { scheduledTime: iso(13, 0, 7), isSnooze: true };
    expect(resolvePlannedDoseAt(ring, undefined)).toBeNull();
  });
});
