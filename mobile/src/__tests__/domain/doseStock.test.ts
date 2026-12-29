import {
  formatStockCount,
  normalizeStockCount,
  parseStockCount,
  stockUnitsPerDose,
} from '../../domain/doseStock';

const perDose = (dosage: string, stockUnit?: string, dosageAmount?: string) =>
  stockUnitsPerDose({ dosage, stockUnit, dosageAmount });

describe('stockUnitsPerDose', () => {
  it.each([
    ['2 tablet', 'tablet', 2],
    ['1 tablet', 'tablet', 1],
    ['2 kapsül', 'kapsul', 2],
    ['3 KAPSÜL', 'kapsül', 3],
    ['2 capsules', 'kapsul', 2],
    ['5 damla', 'damla', 5],
  ])('dozun birimi stok birimiyle aynıysa adedi verir: %s / %s', (dosage, unit, expected) => {
    expect(perDose(dosage, unit)).toBe(expected);
  });

  it('kayıtta boşluğu silinmiş dozu da okur', () => {
    expect(perDose('2tablet', 'tablet', '2')).toBe(2);
  });

  it.each([
    ['1/2 tablet', 0.5],
    ['1 / 2 tablet', 0.5],
    ['½ tablet', 0.5],
    ['1½ tablet', 1.5],
    ['1 1/2 tablet', 1.5],
    ['0,5 tablet', 0.5],
    ['1,5 tablet', 1.5],
    ['1.5 tablet', 1.5],
    ['3/4 tablet', 0.75],
  ])('kesirli dozu okur: %s', (dosage, expected) => {
    expect(perDose(dosage, 'tablet')).toBe(expected);
  });

  it('boşluğu silinince belirsizleşen "1 1/2" değerini miktar alanından çözer', () => {
    expect(perDose('11/2tablet', 'tablet', '1 1/2')).toBe(1.5);
    // Miktar alanı yoksa 11/2 mi 1 1/2 mi bilinmez.
    expect(perDose('11/2tablet', 'tablet')).toBe(1);
  });

  it.each([
    ['500 mg', 'tablet', '500'],
    ['500mg', 'tablet', '1'],
    ['500 mg tablet', 'tablet', undefined],
    ['5 ml', 'damla', '5'],
    ['2 kapsül', 'tablet', '2'],
    ['2 tablet', undefined, '2'],
    ['1-2 tablet', 'tablet', undefined],
    ['2x1 tablet', 'tablet', undefined],
    ['0 tablet', 'tablet', '0'],
    ['1/0 tablet', 'tablet', undefined],
    ['tablet', 'tablet', '2'],
    ['', 'tablet', '2'],
  ])('adet bilinmiyorsa 1 sayar: %s / %s', (dosage, unit, amount) => {
    expect(perDose(dosage, unit, amount)).toBe(1);
  });

  it('miktar alanı doz metniyle çelişirse doz metnine uyar', () => {
    expect(perDose('2 tablet', 'tablet', '500')).toBe(2);
  });

  it('adet olamayacak kadar büyük sayıyı ilacın gücü sayar', () => {
    // "500mg" okunduktan sonra form seçilirse kayıt "500 tablet" oluyor.
    expect(perDose('500 tablet', 'tablet', '500')).toBe(1);
    expect(perDose('30 damla', 'damla', '30')).toBe(30);
  });

  it('doz metni olmayan eski kayıtta 1 sayar', () => {
    expect(stockUnitsPerDose({ dosage: undefined as unknown as string, stockUnit: 'tablet' })).toBe(
      1
    );
  });
});

describe('normalizeStockCount', () => {
  it('eksiye düşürmez', () => {
    expect(normalizeStockCount(1 - 2)).toBe(0);
  });

  it('kayan nokta artığını temizler', () => {
    expect(normalizeStockCount(0.3 - 0.1)).toBe(0.2);
  });

  it('üçte birlik dozlar bir tableti tam bitirir', () => {
    let stock = 1;
    for (let dose = 0; dose < 3; dose += 1) stock = normalizeStockCount(stock - 1 / 3);
    expect(stock).toBe(0);
  });
});

describe('formatStockCount', () => {
  it('ondalığı dile göre yazar', () => {
    expect(formatStockCount(9.5, 'tr')).toBe('9,5');
    expect(formatStockCount(9.5, 'en')).toBe('9.5');
  });

  it('tam sayıyı olduğu gibi, uzun kesri iki haneyle yazar', () => {
    expect(formatStockCount(10, 'tr')).toBe('10');
    expect(formatStockCount(9.6667, 'tr')).toBe('9,67');
  });
});

describe('parseStockCount', () => {
  it.each([
    ['12', 12],
    ['9,5', 9.5],
    ['9.5', 9.5],
    ['9,', 9],
    ['', 0],
  ])('yazılan stoku okur: "%s"', (text, expected) => {
    expect(parseStockCount(text)).toBe(expected);
  });

  it.each(['-', '1,2,3', '-4', 'abc'])('sayı olmayan girişi reddeder: "%s"', text => {
    expect(parseStockCount(text)).toBeNull();
  });
});
