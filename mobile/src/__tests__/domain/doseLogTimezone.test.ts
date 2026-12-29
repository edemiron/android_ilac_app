/**
 * Doz gününün saat dilimi sınırları — `domain/doseLog.ts` (Hata 2'nin kalan noktaları).
 *
 * Sorun: alarm/bildirim yolları `scheduledTime`ı `toISOString()` (UTC-Z) ile yazıyordu,
 * Ana ekran/İstatistik/widget ise log'u `scheduledTime.startsWith('yyyy-MM-dd')` önekiyle
 * güne eşliyordu. Türkiye (UTC+3) saatiyle 00:00–03:00 arasındaki doz bir ÖNCEKİ UTC
 * gününe düşüyor, bugünün log'u sayılmıyor ve doz "bekliyor" görünüyordu.
 *
 * İki katman sınanır:
 *  1. `resolveLocalDoseMoment(..., utcOffsetMinutes)` ile Europe/Istanbul (+180) ve UTC (0)
 *     — makinenin saat dilimine BAĞIMSIZ. (Jest'te `process.env.TZ` çalışma anında
 *     `Date`e yansımıyor; bu yüzden ofset parametresi.)
 *  2. Uygulama yolu (cihaz saat dilimi): Z metni YEREL bir `Date`ten üretilir
 *     (`new Date(y, m, d, hh, mm).toISOString()`); test her saat diliminde geçer ve
 *     UTC'nin ilerisindeki bir makinede (TR) hatayı gerçekten yeniden üretir.
 */

import {
  completeScheduledTime,
  findDoseLogOnLocalDate,
  getRemoteLogLocalDateKey,
  getScheduledLocalDateKey,
  isLogOnLocalDate,
  resolveLocalDoseMoment,
  toLocalSlotMinute,
} from '../../domain/doseLog';
import {
  buildMedicineLogSlotKey,
  normalizeMedicineLogsBySlot,
} from '../../stores/helpers/medicineLogs';
import { calculateCurrentStreak } from '../../stores/helpers/dateTime';
import { markMissedReminders } from '../../utils/missedReminders';
import { createDayReminderReader } from '../../stores/helpers/dayReminders';
import { buildReport } from '../../screens/StatisticsScreen/report';
import type { Medicine, MedicineLog, ReminderTime } from '../../types';

const ISTANBUL = 180;
const UTC = 0;

/** Cihazın yerel saatiyle verilen anın UTC-Z yazımı (alarm yolunun ürettiği biçim). */
function localZ(y: number, m: number, d: number, hh: number, mm: number): string {
  return new Date(y, m - 1, d, hh, mm, 0, 0).toISOString();
}

describe('resolveLocalDoseMoment — Europe/Istanbul ve UTC sınırları', () => {
  // Her satır: Istanbul duvar saati, onun UTC-Z yazımı, Istanbul'da ve UTC'de beklenen.
  const cases: Array<{
    label: string;
    z: string;
    istanbul: { dateKey: string; time: string };
    utc: { dateKey: string; time: string };
  }> = [
    {
      label: '23:30 (gün bitmeden)',
      z: '2026-12-19T20:30:00.000Z',
      istanbul: { dateKey: '2026-12-19', time: '23:30' },
      utc: { dateKey: '2026-12-19', time: '20:30' },
    },
    {
      label: '00:30 (eski önek bunu DÜNE atıyordu)',
      z: '2026-12-19T21:30:00.000Z',
      istanbul: { dateKey: '2026-12-20', time: '00:30' },
      utc: { dateKey: '2026-12-19', time: '21:30' },
    },
    {
      label: '02:59 (riskli aralığın son dakikası)',
      z: '2026-12-19T23:59:00.000Z',
      istanbul: { dateKey: '2026-12-20', time: '02:59' },
      utc: { dateKey: '2026-12-19', time: '23:59' },
    },
    {
      label: '03:00 (UTC günü de değişti)',
      z: '2026-12-20T00:00:00.000Z',
      istanbul: { dateKey: '2026-12-20', time: '03:00' },
      utc: { dateKey: '2026-12-20', time: '00:00' },
    },
  ];

  it.each(cases)('Istanbul $label', ({ z, istanbul }) => {
    expect(resolveLocalDoseMoment(z, ISTANBUL)).toEqual(istanbul);
  });

  it.each(cases)('UTC cihazda aynı an — $label', ({ z, utc }) => {
    expect(resolveLocalDoseMoment(z, UTC)).toEqual(utc);
  });

  it('UTC cihazda yerel 00:30 / 23:30 kendi gününde kalır', () => {
    expect(resolveLocalDoseMoment('2026-12-20T00:30:00.000Z', UTC)).toEqual({
      dateKey: '2026-12-20',
      time: '00:30',
    });
    expect(resolveLocalDoseMoment('2026-12-20T23:30:00.000Z', UTC)).toEqual({
      dateKey: '2026-12-20',
      time: '23:30',
    });
  });

  it('ofsetli ISO (+03:00) doğru ana çevrilir', () => {
    expect(resolveLocalDoseMoment('2026-12-20T00:30:00+03:00', ISTANBUL)).toEqual({
      dateKey: '2026-12-20',
      time: '00:30',
    });
    expect(resolveLocalDoseMoment('2026-12-20T00:30:00+03:00', UTC)).toEqual({
      dateKey: '2026-12-19',
      time: '21:30',
    });
  });

  it('ofsetsiz yerel biçim saat diliminden ETKİLENMEZ (duvar saati olduğu gibi)', () => {
    for (const offset of [ISTANBUL, UTC, -300]) {
      expect(resolveLocalDoseMoment('2026-12-20T00:30:00', offset)).toEqual({
        dateKey: '2026-12-20',
        time: '00:30',
      });
    }
    expect(resolveLocalDoseMoment('2026-12-20 02:59', UTC)).toEqual({
      dateKey: '2026-12-20',
      time: '02:59',
    });
  });

  it('date-only metin UTC gece yarısı sayılmaz (UTC gerisindeki dilimde de aynı gün)', () => {
    expect(resolveLocalDoseMoment('2026-12-20', -300)).toEqual({
      dateKey: '2026-12-20',
      time: null,
    });
  });

  it('epoch-ms metni de çevrilir', () => {
    const epoch = String(Date.parse('2026-12-19T21:30:00.000Z'));
    expect(resolveLocalDoseMoment(epoch, ISTANBUL)).toEqual({
      dateKey: '2026-12-20',
      time: '00:30',
    });
  });

  it.each([undefined, null, '', '   ', '08:00', 'bozuk', '2026-02-30', '2026-13-01T08:00:00'])(
    'geçersiz/günsüz değer güvenli null döner: %p',
    value => {
      expect(resolveLocalDoseMoment(value as string | null | undefined)).toBeNull();
    }
  );
});

describe('cihaz saat dilimiyle gün eşleme (uygulama yolu)', () => {
  it.each([
    [23, 30, '2026-12-19', 19],
    [0, 30, '2026-12-20', 20],
    [2, 59, '2026-12-20', 20],
    [3, 0, '2026-12-20', 20],
  ])('yerel %i:%i dozu UTC-Z yazılsa da YEREL gününe düşer', (hh, mm, dateKey, day) => {
    const z = localZ(2026, 12, day, hh, mm);
    expect(getScheduledLocalDateKey(z)).toBe(dateKey);
    expect(isLogOnLocalDate({ scheduledTime: z }, dateKey)).toBe(true);
  });

  it('aynı dozun UTC-Z ve yerel yazımı AYNI slot anahtarını verir', () => {
    const local = '2026-12-20T00:30:00';
    const z = localZ(2026, 12, 20, 0, 30);
    expect(toLocalSlotMinute(z)).toBe('2026-12-20T00:30');
    expect(toLocalSlotMinute(local)).toBe('2026-12-20T00:30');
    expect(buildMedicineLogSlotKey('rt-1', z)).toBe(buildMedicineLogSlotKey('rt-1', local));
  });

  it('saniye/milisaniye farkı ayrı slot üretmez; farklı dakika üretir', () => {
    const base = new Date(2026, 11, 20, 8, 0, 0, 0);
    const withSeconds = new Date(2026, 11, 20, 8, 0, 27, 123).toISOString();
    expect(buildMedicineLogSlotKey('rt-1', withSeconds)).toBe(
      buildMedicineLogSlotKey('rt-1', base.toISOString())
    );
    expect(buildMedicineLogSlotKey('rt-1', '2026-12-20T08:01:00')).not.toBe(
      buildMedicineLogSlotKey('rt-1', '2026-12-20T08:00:00')
    );
  });

  it('ayrıştırılamayan scheduledTime ham dizeyle slotlanır (eski davranış)', () => {
    expect(buildMedicineLogSlotKey('rt-1', '08:00')).toBe('rt-1__08:00');
  });

  it('normalizeMedicineLogsBySlot: UTC-Z missed + yerel taken aynı doz → tek kayıt (taken)', () => {
    const logs: MedicineLog[] = [
      {
        id: 'auto-missed',
        medicineId: 'med-1',
        reminderTimeId: 'rt-1',
        scheduledTime: localZ(2026, 12, 20, 0, 30),
        status: 'missed',
      },
      {
        id: 'home-taken',
        medicineId: 'med-1',
        reminderTimeId: 'rt-1',
        scheduledTime: '2026-12-20T00:30:00',
        status: 'taken',
      },
    ];
    const normalized = normalizeMedicineLogsBySlot(logs);
    expect(normalized).toHaveLength(1);
    expect(normalized[0].id).toBe('home-taken');
  });
});

const medicine: Medicine = {
  id: 'med-1',
  name: 'Test',
  dosage: '1',
  isActive: true,
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  color: '#FF6B6B',
  frequency: 1,
  startDate: '2024-01-01',
};

const nightReminder: ReminderTime = {
  id: 'rt-night',
  medicineId: 'med-1',
  time: '00:30',
  isEnabled: true,
};

describe('okuma noktaları — gece yarısından sonra UTC-Z yazılmış doz', () => {
  const takenZ: MedicineLog = {
    id: 'log-1',
    medicineId: 'med-1',
    reminderTimeId: 'rt-night',
    scheduledTime: localZ(2026, 12, 20, 0, 30),
    status: 'taken',
  };

  it('markMissedReminders alınmış doz için ikinci bir missed üretmez', () => {
    const now = new Date(2026, 11, 20, 2, 0); // yerel 02:00, grace (60 dk) geçti
    const startedToday = { ...medicine, startDate: '2026-12-20T00:00:00' };
    expect(markMissedReminders([startedToday], [nightReminder], [takenZ], now)).toEqual([]);
    // Kontrol: log yokken gerçekten missed üretiliyor.
    expect(markMissedReminders([startedToday], [nightReminder], [], now)).toHaveLength(1);
  });

  it('Takvim dozu kendi gününde alınmış gösterir, önceki güne yazmaz', () => {
    const now = new Date(2026, 11, 20, 12, 0);
    const read = createDayReminderReader([medicine], [nightReminder], [takenZ]);
    expect(read(now, now).map(({ log }) => log?.id)).toEqual(['log-1']);
    expect(read(new Date(2026, 11, 19), now).map(({ log }) => log?.id)).toEqual([undefined]);
  });

  it('calculateCurrentStreak bugünün alınan dozunu dünün kaçırılanına karıştırmaz', () => {
    const now = new Date(2026, 11, 20, 12, 0);
    const yesterdayMissed: MedicineLog = {
      ...takenZ,
      id: 'log-0',
      reminderTimeId: 'rt-noon',
      scheduledTime: '2026-12-19T12:00:00',
      status: 'missed',
    };
    // Eski `slice(0, 10)` TR'de bugünkü 00:30 dozunu 19 Aralık'a atıp seriyi 0 yapıyordu.
    expect(
      calculateCurrentStreak([yesterdayMissed, takenZ], [medicine], [nightReminder], now)
    ).toBe(1);
  });

  it('rapor dozu YEREL saatinin vaktine yazar', () => {
    const missed = (id: string, scheduledTime: string): MedicineLog => ({
      ...takenZ,
      id,
      scheduledTime,
      status: 'missed',
    });
    const { slots, weakestSlot } = buildReport(
      [medicine],
      [missed('a', localZ(2026, 12, 20, 13, 0)), missed('b', '2026-12-21T13:00:00')],
      7,
      new Date(2026, 11, 21, 18, 0)
    );
    expect(slots.map(({ key, share }) => [key, share.missed])).toEqual([['noon', 2]]);
    expect(weakestSlot).toBe('noon');
  });
});

describe('bakıcı kayıtları — findDoseLogOnLocalDate', () => {
  const today = '2026-12-20';
  type RemoteLog = Pick<MedicineLog, 'medicineId' | 'status'> &
    Partial<Pick<MedicineLog, 'reminderTimeId' | 'scheduledTime' | 'takenAt'>>;

  it('DÜNKÜ aynı saatli kayıt bugünkü dozu kapatmaz', () => {
    const logs: RemoteLog[] = [
      {
        medicineId: 'med-1',
        reminderTimeId: 'rt-1',
        scheduledTime: '2026-12-19T08:00:00',
        status: 'taken',
      },
    ];
    expect(
      findDoseLogOnLocalDate(
        logs,
        { medicineId: 'med-1', reminderTimeId: 'rt-1', time: '08:00' },
        today
      )
    ).toBeUndefined();
  });

  it('çok dozlu ilaçta sabah kaydı akşam dozunu kapatmaz', () => {
    const logs: RemoteLog[] = [
      {
        medicineId: 'med-1',
        reminderTimeId: 'rt-am',
        scheduledTime: '2026-12-20T08:00:00',
        status: 'taken',
        takenAt: localZ(2026, 12, 20, 8, 5),
      },
    ];
    expect(
      findDoseLogOnLocalDate(
        logs,
        { medicineId: 'med-1', reminderTimeId: 'rt-pm', time: '20:00' },
        today
      )
    ).toBeUndefined();
    expect(
      findDoseLogOnLocalDate(
        logs,
        { medicineId: 'med-1', reminderTimeId: 'rt-am', time: '08:00' },
        today
      )
    ).toBe(logs[0]);
  });

  it('bakıcının yalnız saatli kaydı gününü takenAt’tan alır (00:30 sınırı dahil)', () => {
    const logs: RemoteLog[] = [
      {
        medicineId: 'med-1',
        scheduledTime: '00:30',
        status: 'taken',
        takenAt: localZ(2026, 12, 20, 0, 40),
      },
    ];
    expect(getRemoteLogLocalDateKey(logs[0])).toBe(today);
    expect(
      findDoseLogOnLocalDate(
        logs,
        { medicineId: 'med-1', reminderTimeId: 'rt-night', time: '00:30' },
        today
      )
    ).toBe(logs[0]);
  });

  it('günü olan scheduledTime takenAt’tan önce gelir', () => {
    expect(
      getRemoteLogLocalDateKey({
        scheduledTime: '2026-12-19T23:30:00',
        takenAt: localZ(2026, 12, 20, 0, 10),
      })
    ).toBe('2026-12-19');
  });
});

describe('completeScheduledTime — günsüz yazımı tamamlar', () => {
  const anchor = new Date(2026, 11, 20, 0, 40);

  it('yalnız saat → anchor’ın YEREL günü', () => {
    expect(completeScheduledTime('00:30', null, anchor)).toBe('2026-12-20T00:30:00');
  });

  it('boş → fallbackTime, o da yoksa anchor saati', () => {
    expect(completeScheduledTime(undefined, '08:00', anchor)).toBe('2026-12-20T08:00:00');
    expect(completeScheduledTime('', null, anchor)).toBe('2026-12-20T00:40:00');
  });

  it('gün+saat içeren değer AYNEN korunur (Z dahil)', () => {
    const z = localZ(2026, 12, 20, 0, 30);
    expect(completeScheduledTime(z, '08:00', anchor)).toBe(z);
    expect(completeScheduledTime('2026-12-19T23:30:00', null, anchor)).toBe('2026-12-19T23:30:00');
  });

  it('date-only değer gününü korur, saati fallback’ten alır', () => {
    expect(completeScheduledTime('2026-12-19', '21:00', anchor)).toBe('2026-12-19T21:00:00');
  });

  it('gece yarısını geçen onay: 12 saatten fazla ileri saat DÜNE yazılır', () => {
    // 23:30 dozu 00:40'ta onaylandı → bugünün henüz gelmemiş 23:30 dozu DEĞİL.
    expect(completeScheduledTime('23:30', null, anchor)).toBe('2026-12-19T23:30:00');
    expect(completeScheduledTime(undefined, '23:30', anchor)).toBe('2026-12-19T23:30:00');
  });

  it('biraz erken onay (12 saatten az ileri) bugünde kalır', () => {
    const evening = new Date(2026, 11, 20, 19, 50);
    expect(completeScheduledTime('20:00', null, evening)).toBe('2026-12-20T20:00:00');
    expect(completeScheduledTime('08:00', null, evening)).toBe('2026-12-20T08:00:00');
  });
});
