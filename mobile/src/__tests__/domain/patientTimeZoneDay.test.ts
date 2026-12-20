/**
 * Bakıcı ekranlarında "bugün"ün HASTANIN saat diliminden hesaplanması
 * (`domain/doseLog.ts` DoseFrame + `domain/caregiverLog.ts`).
 *
 * Saat dilimleri açık IANA adıyla verilir (Jest'te `process.env.TZ` çalışma anında `Date`e
 * yansımaz): UTC, Europe/Istanbul (+03), America/New_York (kışın -05). Sonuçlar makinenin
 * saat diliminden bağımsızdır; saat dilimi verilmeyince (alan yok) cihaz gününe düşüş ayrıca
 * yerel `Date`lerle sınanır.
 */

import {
  buildCaregiverTakenFields,
  projectCaregiverLogs,
  resolveCaregiverDoseForPatient,
} from '../../domain/caregiverLog';
import {
  findDoseLogOnLocalDate,
  getDateKeyInFrame,
  getLocalDateKey,
  getRemoteLogLocalDateKey,
  getScheduledLocalDateKey,
} from '../../domain/doseLog';
import type { Medicine, MedicineLog, ReminderTime } from '../../types';

const UTC = 'UTC';
const ISTANBUL = 'Europe/Istanbul';
const NEW_YORK = 'America/New_York';

describe('getDateKeyInFrame — "bugün" hesabı', () => {
  // 2026-12-20 01:30 İstanbul = 2026-12-19 22:30 UTC = 2026-12-19 17:30 New York.
  const instant = new Date('2026-12-19T22:30:00.000Z');

  it.each([
    { zone: UTC, key: '2026-12-19' },
    { zone: ISTANBUL, key: '2026-12-20' },
    { zone: NEW_YORK, key: '2026-12-19' },
  ])('$zone → $key', ({ zone, key }) => {
    expect(getDateKeyInFrame(instant, zone)).toBe(key);
  });

  it('alan yok / geçersiz saat dilimi → cihaz günü (mevcut davranış)', () => {
    const now = new Date(2026, 11, 20, 0, 5);
    expect(getDateKeyInFrame(now)).toBe(getLocalDateKey(now));
    expect(getDateKeyInFrame(now, null)).toBe(getLocalDateKey(now));
    expect(getDateKeyInFrame(now, 'Mars/Olympus')).toBe(getLocalDateKey(now));
  });

  it('sayısal ofset (yalnız test) sabit çerçeve gibi çalışır', () => {
    expect(getDateKeyInFrame(instant, 180)).toBe('2026-12-20');
    expect(getDateKeyInFrame(instant, -300)).toBe('2026-12-19');
  });
});

describe('günü saat diliminden bağımsız yazılmış kayıtlar — hastanın çerçevesinde okunur', () => {
  // İstanbul 20 Aralık 00:00 = 19 Aralık 21:00 UTC = New York 19 Aralık 16:00.
  const zIso = '2026-12-19T21:00:00.000Z';

  it.each([
    { zone: ISTANBUL, day: '2026-12-20', time: '00:00' },
    { zone: NEW_YORK, day: '2026-12-19', time: '16:00' },
    { zone: UTC, day: '2026-12-19', time: '21:00' },
  ])('Z’li ISO kaydı: $zone → gün $day, saat $time', ({ zone, day, time }) => {
    expect(getScheduledLocalDateKey(zIso, zone)).toBe(day);
    const log = { medicineId: 'm', scheduledTime: zIso, status: 'taken' };
    expect(findDoseLogOnLocalDate([log], { medicineId: 'm', time }, day, zone)).toBe(log);
  });

  it('epoch-ms metni de hastanın çerçevesinde okunur', () => {
    const epoch = String(new Date(zIso).getTime());
    expect(getScheduledLocalDateKey(epoch, ISTANBUL)).toBe('2026-12-20');
    expect(getScheduledLocalDateKey(epoch, NEW_YORK)).toBe('2026-12-19');
  });

  it('Z’li kayıt hastanın çerçevesinde doğru güne ve dozuna düşer, bakıcının çerçevesinde düşmez', () => {
    const log = { medicineId: 'm', scheduledTime: zIso, status: 'taken' };
    // Bakıcı (New York) çerçevesi: kayıt 19 Aralık'ta, bugün 19 Aralık → eşleşir ama saat 16:00.
    expect(
      findDoseLogOnLocalDate([log], { medicineId: 'm', time: '00:00' }, '2026-12-19', NEW_YORK)
    ).toBeUndefined();
    // Hastanın çerçevesi: 20 Aralık 00:00 → doğru doz, doğru gün.
    expect(
      findDoseLogOnLocalDate([log], { medicineId: 'm', time: '00:00' }, '2026-12-20', ISTANBUL)
    ).toBe(log);
  });

  it('ofsetsiz yerel metin çerçeveden bağımsız: olduğu gibi okunur', () => {
    for (const zone of [UTC, ISTANBUL, NEW_YORK]) {
      expect(getScheduledLocalDateKey('2026-12-20T08:00:00', zone)).toBe('2026-12-20');
    }
  });

  it('çerçeve verilmeyince davranış değişmez (cihaz saat dilimi)', () => {
    const local = new Date(2026, 11, 20, 8, 0);
    expect(getScheduledLocalDateKey(local.toISOString())).toBe('2026-12-20');
    expect(getRemoteLogLocalDateKey({ scheduledTime: '08:00', takenAt: local.toISOString() })).toBe(
      '2026-12-20'
    );
  });
});

describe('bakıcı kaydı: bakıcı New York, hasta İstanbul', () => {
  const medicines = [{ id: 'med-2', name: 'Coraspin' }] as Medicine[];
  const reminderTimes = [
    { id: 'rt-two', medicineId: 'med-2', time: '02:00', isEnabled: true },
  ] as ReminderTime[];

  // Bakıcı New York'ta 19 Aralık 18:10'da (= İstanbul 20 Aralık 02:10) "Hasta aldı" diyor.
  const confirmedAt = new Date('2026-12-19T23:10:00.000Z');
  const fields = buildCaregiverTakenFields('02:00', confirmedAt, -300);
  const caregiverLog = {
    id: 'cg-1',
    medicineId: 'med-2',
    medicineName: 'Coraspin',
    status: 'taken',
    source: 'caregiver_action',
    actorUid: 'bakici-uid',
    ...fields,
  } as MedicineLog;

  it('bakıcının duvar saatiyle yazılan gün (19 Aralık) hastanın gününe (20 Aralık) çevrilir', () => {
    expect(fields.scheduledTime).toBe('2026-12-19T02:00:00');
    expect(getDateKeyInFrame(confirmedAt, ISTANBUL)).toBe('2026-12-20');

    const dose = { medicineId: 'med-2', reminderTimeId: 'rt-two', time: '02:00' };

    // ESKİ davranış (bakıcı günü hastanın "bugün"üyle karşılaştırılıyordu): doz "bekliyor" kalırdı.
    expect(findDoseLogOnLocalDate([caregiverLog], dose, '2026-12-20', ISTANBUL)).toBeUndefined();

    // Yeni: kayıt hastanın çerçevesinde çözülür, doz "alındı" görünür.
    const projected = projectCaregiverLogs([caregiverLog], medicines, reminderTimes, ISTANBUL);
    expect(projected[0].scheduledTime).toBe('2026-12-20T02:00:00');
    expect(findDoseLogOnLocalDate(projected, dose, '2026-12-20', ISTANBUL)?.status).toBe('taken');
  });

  it('eski günsüz HH:mm kaydı da takenAt anından hastanın gününe çözülür', () => {
    const legacy = {
      ...caregiverLog,
      scheduledTime: '02:00',
    } as MedicineLog;
    const projected = projectCaregiverLogs([legacy], medicines, reminderTimes, ISTANBUL);
    expect(projected[0].scheduledTime).toBe('2026-12-20T02:00:00');
  });

  it('çözümleme idempotent', () => {
    const once = projectCaregiverLogs([caregiverLog], medicines, reminderTimes, ISTANBUL);
    const twice = projectCaregiverLogs(once, medicines, reminderTimes, ISTANBUL);
    expect(twice).toEqual(once);
  });

  it('resolveCaregiverDoseForPatient saat dilimi adını çerçeve olarak kabul eder', () => {
    const resolved = resolveCaregiverDoseForPatient(
      caregiverLog,
      medicines,
      reminderTimes,
      confirmedAt,
      ISTANBUL
    );
    expect(resolved.scheduledTime).toBe('2026-12-20T02:00:00');
    expect(resolved.reminderTime?.id).toBe('rt-two');
  });

  it('bakıcı hasta ile AYNI saat dilimindeyse gün değişmez', () => {
    const sameZone = buildCaregiverTakenFields('02:00', confirmedAt, 180);
    const log = { ...caregiverLog, ...sameZone } as MedicineLog;
    expect(sameZone.scheduledTime).toBe('2026-12-20T02:00:00');
    const projected = projectCaregiverLogs([log], medicines, reminderTimes, ISTANBUL);
    expect(projected[0].scheduledTime).toBe('2026-12-20T02:00:00');
  });
});
