/**
 * Bakıcı doz kayıtlarının GÜN bilgisi — `domain/caregiverLog.ts`.
 *
 * Kapatılan açıklar:
 *  1. Bakıcı kaydı `scheduledTime`a yalnız `HH:mm` yazıyordu, `reminderTimeId` yoktu.
 *  2. Hastanın cihazında eski günsüz kayıtlar hiçbir güne/doza eşlenmiyordu.
 *  3. Bakıcı ile hasta farklı saat dilimindeyse ofsetsiz günlü yazım bakıcının
 *     duvar saatiyle okunuyordu.
 *
 * Saat dilimleri `utcOffsetMinutes` ile sınanır (Jest'te `process.env.TZ` çalışma
 * anında `Date`e yansımıyor; Windows'ta başlangıçta verilse de yok sayılıyor):
 * UTC = 0, Europe/Istanbul = +180, America/New_York (Aralık, EST) = -300.
 * Uygulama yolu (cihaz saat dilimi) ayrıca yerel `Date`lerle sınanır.
 */

import {
  buildCaregiverTakenFields,
  projectCaregiverLogForPatient,
  projectCaregiverLogs,
  resolveCaregiverDoseForPatient,
} from '../../domain/caregiverLog';
import {
  findDoseLogOnLocalDate,
  getScheduledLocalDateKey,
  isLogOnLocalDate,
  resolvePatientDoseTime,
} from '../../domain/doseLog';
import { normalizeMedicineLogsBySlot } from '../../stores/helpers/medicineLogs';
import type { Medicine, MedicineLog, ReminderTime } from '../../types';

const UTC = 0;
const ISTANBUL = 180;
const NEW_YORK = -300;

const medicines = [
  { id: 'med-1', name: 'Aspirin' },
  { id: 'med-2', name: 'Coraspin' },
] as Medicine[];

const reminderTimes = [
  { id: 'rt-am', medicineId: 'med-1', time: '08:00', isEnabled: true },
  { id: 'rt-night', medicineId: 'med-1', time: '23:30', isEnabled: true },
  { id: 'rt-two', medicineId: 'med-2', time: '02:00', isEnabled: true },
  { id: 'rt-one', medicineId: 'med-2', time: '01:00', isEnabled: true },
] as ReminderTime[];

function caregiverLog(overrides: Partial<MedicineLog>): MedicineLog {
  return {
    id: 'cg-1',
    medicineId: 'med-1',
    medicineName: 'Aspirin',
    status: 'taken',
    source: 'caregiver_action',
    actorUid: 'bakici-uid',
    ...overrides,
  } as MedicineLog;
}

describe('yazım — buildCaregiverTakenFields (bakıcı cihazı)', () => {
  // 23:30 dozu, bakıcının yerel saatiyle 20 Aralık 00:05'te onaylanıyor.
  const cases: Array<{ label: string; offset: number; confirmedAt: string }> = [
    { label: 'UTC', offset: UTC, confirmedAt: '2026-12-20T00:05:00.000Z' },
    { label: 'Europe/Istanbul', offset: ISTANBUL, confirmedAt: '2026-12-19T21:05:00.000Z' },
    { label: 'America/New_York', offset: NEW_YORK, confirmedAt: '2026-12-20T05:05:00.000Z' },
  ];

  it.each(cases)(
    '$label: 23:30 dozu 00:05 onayı DÜNÜN günüyle yazılır',
    ({ offset, confirmedAt }) => {
      const now = new Date(confirmedAt);
      const fields = buildCaregiverTakenFields('23:30', now, offset);
      expect(fields.scheduledTime).toBe('2026-12-19T23:30:00');
      // Gün ve onay AYNI andan: hasta tarafı günü bu andan türetir.
      expect(fields.takenAt).toBe(confirmedAt);
    }
  );

  it.each(cases)(
    '$label: hasta aynı saat diliminde yazılanın AYNISINI çözer',
    ({ offset, confirmedAt }) => {
      const fields = buildCaregiverTakenFields('23:30', new Date(confirmedAt), offset);
      const projected = projectCaregiverLogForPatient(
        caregiverLog({ ...fields }),
        medicines,
        reminderTimes,
        offset
      );
      expect(projected.scheduledTime).toBe(fields.scheduledTime);
      expect(projected.reminderTimeId).toBe('rt-night');
    }
  );

  it('saat bilgisi yoksa uydurma saat yazılmaz (eski davranış: boş kalır)', () => {
    expect(buildCaregiverTakenFields('', new Date('2026-12-20T10:00:00.000Z'), ISTANBUL)).toEqual({
      scheduledTime: '',
      takenAt: '2026-12-20T10:00:00.000Z',
    });
  });

  it('cihaz saat dilimi (uygulama yolu): yerel 00:05 onayı → dünün 23:30’u', () => {
    const now = new Date(2026, 11, 20, 0, 5);
    const fields = buildCaregiverTakenFields('23:30', now);
    expect(fields.scheduledTime).toBe('2026-12-19T23:30:00');
    expect(getScheduledLocalDateKey(fields.scheduledTime)).toBe('2026-12-19');
  });
});

describe('okuma — farklı saat dilimleri (açık 3)', () => {
  it('bakıcı New York, hasta İstanbul: gün HASTANIN saat diliminden çıkar', () => {
    // Hastanın 02:00 dozu (İstanbul 20 Aralık 02:00). Bakıcı New York'ta 19 Aralık
    // 18:10'da (= İstanbul 20 Aralık 02:10) "Hasta aldı" diyor.
    const fields = buildCaregiverTakenFields(
      '02:00',
      new Date('2026-12-19T23:10:00.000Z'),
      NEW_YORK
    );
    // Bakıcı kendi duvar saatine göre 19 Aralık yazar (ofsetsiz metin onun günü).
    expect(fields.scheduledTime).toBe('2026-12-19T02:00:00');

    const projected = projectCaregiverLogForPatient(
      caregiverLog({ ...fields, medicineId: 'med-2', medicineName: 'Coraspin' }),
      medicines,
      reminderTimes,
      ISTANBUL
    );
    expect(projected.scheduledTime).toBe('2026-12-20T02:00:00');
    expect(projected.reminderTimeId).toBe('rt-two');
  });

  it('bakıcı UTC, hasta İstanbul: gece yarısından sonraki doz hastanın gününe düşer', () => {
    // İstanbul 20 Aralık 01:00 dozu; bakıcı UTC 19 Aralık 22:15'te onaylıyor.
    const fields = buildCaregiverTakenFields('01:00', new Date('2026-12-19T22:15:00.000Z'), UTC);
    expect(fields.scheduledTime).toBe('2026-12-19T01:00:00');
    const projected = projectCaregiverLogForPatient(
      caregiverLog({ ...fields, medicineId: 'med-2', medicineName: 'Coraspin' }),
      medicines,
      reminderTimes,
      ISTANBUL
    );
    expect(projected.scheduledTime).toBe('2026-12-20T01:00:00');
    expect(projected.reminderTimeId).toBe('rt-one');
  });
});

describe('okuma — eski günsüz HH:mm bakıcı kayıtları (açık 2)', () => {
  // Eski sürüm: medicineId boş, reminderTimeId yok, scheduledTime yalnız saat.
  const legacy = caregiverLog({
    medicineId: '',
    scheduledTime: '23:30',
    takenAt: '2026-12-19T21:05:00.000Z', // İstanbul 20 Aralık 00:05
  });

  it.each([
    { label: 'Europe/Istanbul', offset: ISTANBUL, expected: '2026-12-19T23:30:00' },
    { label: 'UTC', offset: UTC, expected: '2026-12-19T23:30:00' },
    { label: 'America/New_York', offset: NEW_YORK, expected: '2026-12-19T23:30:00' },
  ])('$label: takenAt anı + slot saatiyle güne ve doza eşlenir', ({ offset, expected }) => {
    const projected = projectCaregiverLogForPatient(legacy, medicines, reminderTimes, offset);
    expect(projected).toMatchObject({
      scheduledTime: expected,
      reminderTimeId: 'rt-night',
      medicineId: 'med-1',
      source: 'caregiver_action',
      actorUid: 'bakici-uid',
    });
  });

  it('İstanbul 08:00 dozu, 08:10 onayı (UTC 05:10) → aynı gün', () => {
    const projected = projectCaregiverLogForPatient(
      caregiverLog({ medicineId: '', scheduledTime: '08:00', takenAt: '2026-12-20T05:10:00.000Z' }),
      medicines,
      reminderTimes,
      ISTANBUL
    );
    expect(projected.scheduledTime).toBe('2026-12-20T08:00:00');
    expect(projected.reminderTimeId).toBe('rt-am');
  });

  it('cihaz saat dilimi (uygulama yolu): eski kayıt Ana ekran gününe düşer', () => {
    const takenAt = new Date(2026, 11, 20, 0, 5).toISOString();
    const [projected] = projectCaregiverLogs(
      [caregiverLog({ medicineId: '', scheduledTime: '23:30', takenAt })],
      medicines,
      reminderTimes
    );
    expect(isLogOnLocalDate(projected, '2026-12-19')).toBe(true);
    expect(projected.reminderTimeId).toBe('rt-night');
  });

  it('idempotent: çözülmüş kayıt yeniden çözülünce AYNI nesne döner', () => {
    const once = projectCaregiverLogForPatient(legacy, medicines, reminderTimes, ISTANBUL);
    expect(projectCaregiverLogForPatient(once, medicines, reminderTimes, ISTANBUL)).toBe(once);
  });

  it('bakıcı kaydı değilse ya da gün/saat çıkarılamıyorsa kayıt DEĞİŞMEZ', () => {
    const own = { ...legacy, source: undefined } as MedicineLog;
    expect(projectCaregiverLogForPatient(own, medicines, reminderTimes, ISTANBUL)).toBe(own);
    const timeless = caregiverLog({ medicineId: '', scheduledTime: '', takenAt: legacy.takenAt });
    expect(projectCaregiverLogForPatient(timeless, medicines, reminderTimes, ISTANBUL)).toBe(
      timeless
    );
  });
});

describe('çift sayım yok — slot düzeyinde normalize', () => {
  const projectedCaregiver = projectCaregiverLogForPatient(
    caregiverLog({
      id: 'cg-1',
      medicineId: '',
      scheduledTime: '23:30',
      takenAt: '2026-12-19T21:05:00.000Z',
    }),
    medicines,
    reminderTimes,
    ISTANBUL
  );
  // Hasta cihazındaki köprünün aynı doz için ürettiği kendi kaydı.
  const patientOwn: MedicineLog = {
    id: 'own-1',
    medicineId: 'med-1',
    reminderTimeId: 'rt-night',
    scheduledTime: '2026-12-19T23:30:00',
    takenAt: '2026-12-19T21:05:01.000Z',
    status: 'taken',
    note: 'Bakıcınız tarafından işaretlendi',
  };

  it('hastanın kendi kaydı + bakıcı kaydı → TEK kayıt, hastanınki kalır (sıra fark etmez)', () => {
    for (const input of [
      [patientOwn, projectedCaregiver],
      [projectedCaregiver, patientOwn],
    ]) {
      const normalized = normalizeMedicineLogsBySlot(input);
      expect(normalized).toHaveLength(1);
      expect(normalized[0].id).toBe('own-1');
    }
  });

  it('hastanın missed kaydı + bakıcının taken kaydı → taken kalır (öncelik)', () => {
    const missed: MedicineLog = {
      ...patientOwn,
      id: 'missed-1',
      status: 'missed',
      takenAt: undefined,
    };
    const normalized = normalizeMedicineLogsBySlot([missed, projectedCaregiver]);
    expect(normalized).toHaveLength(1);
    expect(normalized[0]).toMatchObject({ id: 'cg-1', status: 'taken' });
  });

  it('farklı günlerin aynı saatli eski bakıcı kayıtları artık TEK slota çökmez', () => {
    const [a, b] = projectCaregiverLogs(
      [
        caregiverLog({
          id: 'a',
          medicineId: '',
          scheduledTime: '08:00',
          takenAt: '2026-12-19T05:10:00.000Z',
        }),
        caregiverLog({
          id: 'b',
          medicineId: '',
          scheduledTime: '08:00',
          takenAt: '2026-12-20T05:10:00.000Z',
        }),
      ],
      medicines,
      reminderTimes
    );
    expect(normalizeMedicineLogsBySlot([a, b])).toHaveLength(2);
  });
});

describe('bakıcı ekranı — findDoseLogOnLocalDate', () => {
  it('aynı doz için missed + taken varsa taken döner (ilk bulunan değil)', () => {
    const logs = [
      {
        medicineId: 'med-1',
        reminderTimeId: 'rt-am',
        scheduledTime: '2026-12-20T08:00:00',
        status: 'missed',
      },
      {
        medicineId: 'med-1',
        reminderTimeId: 'rt-am',
        scheduledTime: '2026-12-20T08:00:00',
        status: 'taken',
      },
    ];
    expect(
      findDoseLogOnLocalDate(
        logs,
        { medicineId: 'med-1', reminderTimeId: 'rt-am', time: '08:00' },
        '2026-12-20'
      )?.status
    ).toBe('taken');
  });

  it('medicineId’si boş eski bakıcı kaydı ilaç adıyla eşlenir ve öncelikte yer alır', () => {
    const logs = [
      {
        medicineId: 'med-1',
        reminderTimeId: 'rt-am',
        scheduledTime: '2026-12-20T08:00:00',
        status: 'missed',
      },
      {
        medicineId: '',
        medicineName: 'aspirin',
        scheduledTime: '08:00',
        takenAt: new Date(2026, 11, 20, 8, 5).toISOString(),
        status: 'taken',
      },
    ];
    const dose = {
      medicineId: 'med-1',
      reminderTimeId: 'rt-am',
      time: '08:00',
      medicineName: 'Aspirin',
    };
    expect(findDoseLogOnLocalDate(logs, dose, '2026-12-20')?.status).toBe('taken');
    // Ad verilmezse eski davranış: kimliksiz kayıt eşlenmez.
    expect(
      findDoseLogOnLocalDate(logs, { ...dose, medicineName: undefined }, '2026-12-20')?.status
    ).toBe('missed');
  });
});

describe('uzak hatırlatma — gün gönderim anından (createdAt)', () => {
  const nudge = {
    medicineId: 'med-1',
    medicineName: 'Aspirin',
    reminderTimeId: 'rt-night',
    scheduledTime: '23:30',
  };
  // İstanbul 19 Aralık 23:50'de gönderildi.
  const sentAt = new Date('2026-12-19T20:50:00.000Z');

  it('ertesi gün öğlen onaylansa da GÖNDERİLDİĞİ günün dozu işaretlenir', () => {
    const resolved = resolveCaregiverDoseForPatient(
      nudge,
      medicines,
      reminderTimes,
      sentAt,
      ISTANBUL
    );
    expect(resolved.reminderTime?.id).toBe('rt-night');
    expect(resolved.scheduledTime).toBe('2026-12-19T23:30:00');
  });

  it('reminderTimeId, aynı saatte iki doz olsa bile doğru dozu seçer', () => {
    const resolved = resolveCaregiverDoseForPatient(
      { ...nudge, reminderTimeId: 'rt-am', scheduledTime: '08:00' },
      medicines,
      reminderTimes,
      sentAt,
      ISTANBUL
    );
    expect(resolved.reminderTime?.id).toBe('rt-am');
  });

  it('kimliği olmayan eski hatırlatma: ilaç + saatle eşlenir; New York’ta gün yine anından', () => {
    const resolved = resolveCaregiverDoseForPatient(
      { medicineId: 'med-1', medicineName: 'Aspirin', scheduledTime: '23:30' },
      medicines,
      reminderTimes,
      sentAt,
      NEW_YORK
    );
    // New York'ta gönderim anı 19 Aralık 15:50 → 23:30 aynı günün (7 saat 40 dk ileride).
    expect(resolved.reminderTime?.id).toBe('rt-night');
    expect(resolved.scheduledTime).toBe('2026-12-19T23:30:00');
  });
});

describe('resolvePatientDoseTime — sınırlar', () => {
  it('anchor yoksa yalnız günlü kayıt kullanılır, günsüz kayıt çözülemez', () => {
    expect(resolvePatientDoseTime('2026-12-19T23:30:00', null, null)).toBe('2026-12-19T23:30:00');
    expect(resolvePatientDoseTime('23:30', null, null)).toBeNull();
  });

  it('kayıtta saat yoksa hatırlatmanın saati kullanılır', () => {
    expect(
      resolvePatientDoseTime('', '08:00', new Date('2026-12-20T05:10:00.000Z'), ISTANBUL)
    ).toBe('2026-12-20T08:00:00');
  });
});
