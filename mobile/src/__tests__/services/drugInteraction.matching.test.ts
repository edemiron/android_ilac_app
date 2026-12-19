/**
 * drugMatches regresyon testleri (checkInteractionLocal / checkInteractions üzerinden).
 *
 * Hata 1: normalizeDrugName "...", "+" gibi girdileri '' yapıyordu ve
 *         `'aspirin'.includes('')` true olduğu için boş ad HER ilaçla eşleşiyordu.
 * Hata 2: koşulsuz alt dize eşleşmesi: "Al" / "Alk" gibi kısa adlar 'alkol' içinde geçtiği
 *         için paracetamol+alkol uyarısı tetikliyordu.
 */

jest.mock('../../utils/logger', () => ({
  createScopedLogger: () => ({
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  }),
}));

import { checkInteractionLocal, checkInteractions } from '../../services/drugInteraction';

describe('drugMatches — boş / noktalama-only adlar', () => {
  const emptyLike = ['...', '+', '  ', '', '---', '()', '.+.'];

  it.each(emptyLike)('"%s" + Aspirin eşleşmemeli', name => {
    expect(checkInteractionLocal(name, 'Aspirin')).toBeNull();
    expect(checkInteractionLocal('Aspirin', name)).toBeNull();
  });

  it.each(emptyLike)('"%s" + Warfarin eşleşmemeli', name => {
    expect(checkInteractionLocal(name, 'Warfarin')).toBeNull();
    expect(checkInteractionLocal('Warfarin', name)).toBeNull();
  });

  it('iki boş ad birbiriyle eşleşmemeli', () => {
    expect(checkInteractionLocal('...', '+')).toBeNull();
    expect(checkInteractionLocal('', '')).toBeNull();
  });

  it('checkInteractions: "..." adlı ilaç mevcut ilaçlarla sahte uyarı üretmez', () => {
    const existing = [{ name: 'Aspirin 100 mg' }, { name: 'Warfarin' }, { name: 'Parol' }];
    expect(checkInteractions('...', existing)).toEqual([]);
    expect(checkInteractions('Aspirin', [{ name: '+' }, { name: '...' }])).toEqual([]);
  });
});

describe('drugMatches — kısa adlar alt dize eşleşmesi yapmaz', () => {
  const shortNames = ['Al', 'Alk', 'Ol', 'Ko', 'C', 'Asp', 'Par', 'Tra'];

  it.each(shortNames)('kısa ad "%s" + Paracetamol: alkol uyarısı tetiklenmez', name => {
    expect(checkInteractionLocal('Paracetamol', name)).toBeNull();
    expect(checkInteractionLocal(name, 'Paracetamol')).toBeNull();
  });

  it.each(shortNames)('kısa ad "%s" + Aspirin/Warfarin: sahte kanama uyarısı yok', name => {
    expect(checkInteractionLocal(name, 'Warfarin')).toBeNull();
    expect(checkInteractionLocal('Aspirin', name)).toBeNull();
  });

  it('checkInteractions: kısa adlı takviye parasetamol+alkol uyarısı tetiklemez', () => {
    expect(checkInteractions('Al', [{ name: 'Paracetamol' }, { name: 'Minoset' }])).toEqual([]);
  });
});

describe('drugMatches — gerçek eşleşmeler korunur', () => {
  it('tam eşleşme (alkol) çalışır', () => {
    const r = checkInteractionLocal('Paracetamol', 'Alkol');
    expect(r).not.toBeNull();
    expect(r?.severity).toBe('high');
  });

  it('ticari ad etken maddeye eşlenir (Parol + alkol)', () => {
    expect(checkInteractionLocal('Parol 500 mg', 'alkol')).not.toBeNull();
  });

  it('doz eklenmiş ad hâlâ eşleşir (alt dize, kısa taraf >= 4)', () => {
    expect(checkInteractionLocal('Aspirin 100 mg', 'Warfarin')).not.toBeNull();
    expect(checkInteractionLocal('simvastatine 20mg', 'grapefruit')).not.toBeNull();
  });

  it('büyük/küçük harf ve baştaki/sondaki boşluk önemsiz', () => {
    expect(checkInteractionLocal('  ASPIRIN ', ' warfarin ')).not.toBeNull();
  });

  it('checkInteractions gerçek çifti yakalar', () => {
    const r = checkInteractions('Aspirin', [{ name: 'Warfarin' }]);
    expect(r).toHaveLength(1);
    expect(r[0].severity).toBe('high');
  });
});

describe('drugMatches — Türkçe yazım eşanlamlıları', () => {
  const warfarinSpellings = [
    'Coumadin 5 mg',
    'Kumadin',
    'Varfarin sodyum 5 mg',
    'VARFARİN',
    'Orfarin 5mg',
    'Warfarin',
  ];

  it.each(warfarinSpellings)('"%s" + Coraspin: yüksek riskli kanama uyarısı verir', name => {
    const forward = checkInteractionLocal(name, 'Coraspin 100 mg');
    const reverse = checkInteractionLocal('Coraspin 100 mg', name);
    expect(forward).not.toBeNull();
    expect(forward?.severity).toBe('high');
    expect(reverse).not.toBeNull();
    expect(reverse?.severity).toBe('high');
  });

  it('uyarıda kullanıcının yazdığı ad görünür (kanonik ad sızmaz)', () => {
    const r = checkInteractionLocal('Kumadin', 'Coraspin 100 mg');
    expect(r?.drug1).toBe('Kumadin');
    expect(r?.drug2).toBe('Coraspin 100 mg');
  });

  it('Parasetamol + Alkol eşleşir', () => {
    expect(checkInteractionLocal('Parasetamol 500 mg', 'Alkol')).not.toBeNull();
  });

  it('büyük harfli noktalı İ: MİNOSET + Deksketoprofen (orta şiddet)', () => {
    const r = checkInteractionLocal('MİNOSET', 'Deksketoprofen');
    expect(r).not.toBeNull();
    expect(r?.severity).toBe('moderate');
  });

  it('noktasız ı katlanır: Aspırın + Warfarin', () => {
    expect(checkInteractionLocal('Aspırın', 'Warfarin')).not.toBeNull();
  });

  it('Naproksen sodyum 550 + Aspirin eşleşir', () => {
    expect(checkInteractionLocal('Naproksen sodyum 550', 'Aspirin')).not.toBeNull();
  });

  it('Klopidogrel + Omeprazol (yazım eşanlamlısı) eşleşir', () => {
    expect(checkInteractionLocal('Klopidogrel 75 mg', 'Omeprazol')).not.toBeNull();
  });

  describe('yanlış pozitif korumaları', () => {
    it('kelime başı kuralı: "Okumadin" Kumadin sayılmaz', () => {
      expect(checkInteractionLocal('Okumadin', 'Aspirin')).toBeNull();
    });

    it('Kumadin + Parol sahte uyarı üretmez', () => {
      expect(checkInteractionLocal('Kumadin', 'Parol')).toBeNull();
    });

    it('Pantoprazol + Klopidogrel sahte uyarı üretmez', () => {
      expect(checkInteractionLocal('Pantoprazol', 'Klopidogrel')).toBeNull();
    });
  });
});
