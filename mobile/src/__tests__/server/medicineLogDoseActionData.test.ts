/* global __dirname */
/**
 * `onMedicineLogCreated` bakıcı bildirimi: "Hasta Aldı" eyleminin ihtiyaç duyduğu
 * `doseTime` / `medicineId` / `reminderTimeId` alanları (patientId zaten vardı).
 */

import fs from 'fs';
import path from 'path';

const SERVER_FUNCTIONS = path.join(__dirname, '..', '..', '..', '..', 'server', 'functions');
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const notify: any = require(path.join(SERVER_FUNCTIONS, 'notify.js'));

describe('buildDoseActionData', () => {
  it('günlü scheduledTime + medicineId + reminderTimeId aynen taşınır', () => {
    expect(
      notify.buildDoseActionData({
        scheduledTime: '2026-12-20T08:00:00',
        medicineId: 'med-1',
        reminderTimeId: 'rt-am',
      })
    ).toEqual({ doseTime: '2026-12-20T08:00:00', medicineId: 'med-1', reminderTimeId: 'rt-am' });
  });

  it('eski kayıt (yalnız HH:mm, kimlik yok) çökmez: alanlar boş metin, doseTime olduğu gibi', () => {
    expect(notify.buildDoseActionData({ scheduledTime: '08:00' })).toEqual({
      doseTime: '08:00',
      medicineId: '',
      reminderTimeId: '',
    });
  });

  it.each([undefined, null, 'metin', 5])('geçersiz kayıt (%p) tümüyle boş metin döner', log => {
    expect(notify.buildDoseActionData(log)).toEqual({
      doseTime: '',
      medicineId: '',
      reminderTimeId: '',
    });
  });

  it('⚠️ FCM data YALNIZ metin: null/sayı/nesne alanlar boş metne düşer', () => {
    const out = notify.buildDoseActionData({
      scheduledTime: null,
      medicineId: 12,
      reminderTimeId: { a: 1 },
    });
    expect(Object.values(out).every(v => v === '')).toBe(true);
  });

  it('uzun değerler üst sınırda kesilir ve kırpılır', () => {
    const out = notify.buildDoseActionData({ medicineId: `  ${'x'.repeat(500)}  ` });
    expect(out.medicineId).toHaveLength(notify.DOSE_FIELD_MAX_LENGTH);
  });
});

describe('onMedicineLogCreated yükü (kaynak kapısı)', () => {
  const code = fs.readFileSync(path.join(SERVER_FUNCTIONS, 'index.js'), 'utf8');
  const start = code.indexOf('exports.onMedicineLogCreated');
  const rest = code.slice(start + 1);
  const next = rest.search(/\nexports\./);
  const body = next === -1 ? rest : rest.slice(0, next);

  it('dataPayload patientId + doz alanlarını (buildDoseActionData) taşır', () => {
    expect(body).toMatch(/patientId: userId/);
    expect(body).toMatch(/\.\.\.buildDoseActionData\(logData\)/);
  });
});
