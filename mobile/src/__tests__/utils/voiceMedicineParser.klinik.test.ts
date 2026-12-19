/**
 * voiceMedicineParser — klinik regresyonlar.
 *
 * 4) "günde" kelimesinin başındaki "gün" süre birimi sanılıyordu ("50 günde 1 kez" -> 50 günlük kür).
 * 5) Türkçe ek almış birimler ("12,5 mikrogramlık", "1000 iuluk") reddedilip MG'ye düşüyordu.
 */

import { parseVoiceMedicinePrescription } from '../../utils/voiceMedicineParser';

describe('süre (durationDays) — "günde" bir süre birimi değildir', () => {
  it.each([
    ['levotiron 50 günde 1 kez'],
    ['Levotiron 50 günde 1 kez aç karnına'],
    ['levotiron 50 gunde 1 kez'],
    ['euthyrox 100 günde bir'],
    ['X 2 ayda 1 kez'],
    ['X 2 haftada 1 kez'],
    ['X 50 günden'],
  ])('"%s" -> süre YOK', text => {
    expect(parseVoiceMedicinePrescription(text).durationDays).toBeUndefined();
  });

  it('"X 50 günde 1 kez" -> doz 50 MG, sıklık 1', () => {
    const r = parseVoiceMedicinePrescription('X 50 günde 1 kez');
    expect(r.durationDays).toBeUndefined();
    expect(r.dosageAmount).toBe('50');
    expect(r.dosage).toBe('50 MG');
    expect(r.frequency).toBe(1);
  });

  it.each([
    ['X 7 gün', 7],
    ['X 7 gün boyunca', 7],
    ['X günde 2 kez 7 gün', 7],
    ['X 7 gün.', 7],
    ['X 7 günlük', 7],
    ['X 2 hafta', 14],
    ['X 2 haftalık', 14],
    ['X 3 ay', 90],
    ['X 3 aylık', 90],
    ['X 10 GÜN', 10],
    ['X 5 days', 5],
    ['X 2 weeks', 14],
  ])('"%s" -> %i gün', (text, days) => {
    expect(parseVoiceMedicinePrescription(text).durationDays).toBe(days);
  });

  it('süre dozaj eşlemesinden çıkarılır', () => {
    const r = parseVoiceMedicinePrescription('Augmentin 1000 mg günde 2 kez 7 günlük');
    expect(r.durationDays).toBe(7);
    expect(r.dosageAmount).toBe('1000');
  });
});

describe('dozaj birimi — Türkçe ek', () => {
  it.each([
    ['levotiron 12,5 mikrogramlık günde 1 kez', '12.5', '12.5 MCG'],
    ['levotiron 12.5 mikrogramlık', '12.5', '12.5 MCG'],
    ['d vitamini 1000 iuluk günde 1 kez', '1000', '1000 IU'],
    ["d vitamini 1000 iu'luk", '1000', '1000 IU'],
    ['parol 500 mglik günde 2 kez', '500', '500 MG'],
    ['parol 500 miligramlık', '500', '500 MG'],
    ['kolsin 0,5 mg', '0.5', '0.5 MG'],
    ['x 25 mcg', '25', '25 MCG'],
    ['x 5 mllik şurup', '5', '5 ML'],
  ])('"%s" -> %s / %s', (text, amount, dosage) => {
    const r = parseVoiceMedicinePrescription(text);
    expect(r.dosageAmount).toBe(amount);
    expect(r.dosage).toBe(dosage);
  });

  it('ekli birim ilaç adına sızmaz', () => {
    expect(parseVoiceMedicinePrescription('levotiron 12,5 mikrogramlık günde 1 kez').name).toBe(
      'Levotiron'
    );
  });

  it('birim olmayan kelimelerin başındaki harfler birim sayılmaz', () => {
    // "5 mgx" gibi tanınmayan ek: birimsiz sayı kuralı korunur (mevcut davranış)
    expect(parseVoiceMedicinePrescription('x 500 gazlı').dosage).not.toBe('500 G');
  });
});
