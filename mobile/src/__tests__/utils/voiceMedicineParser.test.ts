import { parseVoiceMedicinePrescription } from '../../utils/voiceMedicineParser';

describe('voiceMedicineParser', () => {
  it('should parse Turkish voice prescription "Günde 2 kez tok karnına Parol 500"', () => {
    const result = parseVoiceMedicinePrescription('Günde 2 kez tok karnına Parol 500');
    expect(result.name).toBe('Parol');
    expect(result.dosageAmount).toBe('500');
    expect(result.frequency).toBe(2);
    expect(result.instruction).toBe('after_meal');
  });

  it('should parse prescription with form and duration "Augmentin 1000 mg kapsül günde 2 defa yemekle birlikte 10 gün"', () => {
    const result = parseVoiceMedicinePrescription(
      'Augmentin 1000 mg kapsül günde 2 defa yemekle birlikte 10 gün'
    );
    expect(result.name).toBe('Augmentin');
    expect(result.dosageAmount).toBe('1000');
    expect(result.medicineForm).toBe('capsule');
    expect(result.frequency).toBe(2);
    expect(result.instruction).toBe('with_meal');
    expect(result.durationDays).toBe(10);
  });

  it('should parse "Sabah akşam yemekten sonra Aspirin 100"', () => {
    const result = parseVoiceMedicinePrescription('Sabah akşam yemekten sonra Aspirin 100');
    expect(result.name).toBe('Aspirin');
    expect(result.dosageAmount).toBe('100');
    expect(result.frequency).toBe(2);
    expect(result.instruction).toBe('after_meal');
  });

  it('should parse "Günde bir defa aç karnına Nexium 40 mg"', () => {
    const result = parseVoiceMedicinePrescription('Günde bir defa aç karnına Nexium 40 mg');
    expect(result.name).toBe('Nexium');
    expect(result.dosageAmount).toBe('40');
    expect(result.frequency).toBe(1);
    expect(result.instruction).toBe('empty_stomach');
  });

  it('should parse "Günde 3 kere şurup Calpol 120 ml 1 hafta"', () => {
    const result = parseVoiceMedicinePrescription('Günde 3 kere şurup Calpol 120 ml 1 hafta');
    expect(result.name).toBe('Calpol');
    expect(result.medicineForm).toBe('syrup');
    expect(result.frequency).toBe(3);
    expect(result.durationDays).toBe(7);
  });

  it('should handle empty or invalid input', () => {
    expect(parseVoiceMedicinePrescription('')).toEqual({ rawText: '' });
    expect(parseVoiceMedicinePrescription(null as any)).toEqual({ rawText: '' });
  });

  // Regresyon: ondalık doz ve mcg/µg birimi kaybı (hasta güvenliği)
  describe('dozaj miktarı ve birimi (tablo tabanlı)', () => {
    const cases: Array<[string, string, string]> = [
      ['xanax 0,5 mg', '0.5', '0.5 MG'],
      ['xanax 0.5 mg günde 2 kez', '0.5', '0.5 MG'],
      ['levotiron 12.5 mcg', '12.5', '12.5 MCG'],
      ['levotiron 12,5 mcg günde 1 kez', '12.5', '12.5 MCG'],
      ['levotiron 50 µg', '50', '50 MCG'],
      ['levotiron 50 μg', '50', '50 MCG'],
      ['levotiron 75 mikrogram', '75', '75 MCG'],
      ['lanoxin 0,125 mg', '0.125', '0.125 MG'],
      ['vitamin d 1000 iu', '1000', '1000 IU'],
      ['Parol 500mg günde 3 kez', '500', '500 MG'],
      ['Nexium 40 mg', '40', '40 MG'],
      ['Parol 500', '500', '500 MG'],
    ];
    it.each(cases)('%s -> %s / %s', (text, amount, dosage) => {
      const r = parseVoiceMedicinePrescription(text);
      expect(r.dosageAmount).toBe(amount);
      expect(r.dosage).toBe(dosage);
    });

    it('ondalık doz ve birim ilaç adına sızmaz', () => {
      expect(parseVoiceMedicinePrescription('xanax 0,5 mg').name).toBe('Xanax');
      expect(parseVoiceMedicinePrescription('Parol 500mg').name).toBe('Parol');
      expect(parseVoiceMedicinePrescription('levotiron 75 mikrogram').name).toBe('Levotiron');
    });

    it('süre ve sıklık ondalık dozu bozmaz', () => {
      const r = parseVoiceMedicinePrescription('xanax 0,5 mg günde 2 kez 10 gün');
      expect(r.dosage).toBe('0.5 MG');
      expect(r.frequency).toBe(2);
      expect(r.durationDays).toBe(10);
    });
  });

  // NxM ("3x1"): N günlük sıklık, M tek seferdeki adet — M asla güç (mg) olmamalı
  describe('NxM ifadesi', () => {
    it('"Parol 3x1": sıklık 3, doz yok, ad temiz', () => {
      const r = parseVoiceMedicinePrescription('Parol 3x1');
      expect(r.frequency).toBe(3);
      expect(r.dosage).toBeUndefined();
      expect(r.dosageAmount).toBeUndefined();
      expect(r.name).toBe('Parol');
    });

    it.each(['Parol 3 x 1', 'Parol 3 çarpı 1', 'Parol 3×1', 'Parol 3*1', 'Parol 3 carpi 1'])(
      '"%s": sıklık 3, M güç olarak okunmaz',
      text => {
        const r = parseVoiceMedicinePrescription(text);
        expect(r.frequency).toBe(3);
        expect(r.dosage).toBeUndefined();
        expect(r.name).toBe('Parol');
      }
    );

    it('güçle birlikte: "Parol 500 mg 2x1" → 500 MG, sıklık 2', () => {
      const r = parseVoiceMedicinePrescription('Parol 500 mg 2x1');
      expect(r.dosage).toBe('500 MG');
      expect(r.frequency).toBe(2);
      expect(r.name).toBe('Parol');
    });

    it('açık sıklık ifadesi NxM üzerinde önceliklidir', () => {
      expect(parseVoiceMedicinePrescription('Parol 3x1 günde 2 kez').frequency).toBe(2);
    });

    it('kapsam dışı N sıklık olarak alınmaz ama M yine güç olmaz', () => {
      const r = parseVoiceMedicinePrescription('Parol 12x1');
      expect(r.frequency).toBeUndefined();
      expect(r.dosage).toBeUndefined();
    });
  });
});
