import { getMedicineStock } from '../../domain/medicineStock';
import { createMedicine } from '../helpers/factories';

const stockOf = (extra: Parameters<typeof createMedicine>[0]) =>
  getMedicineStock(createMedicine({ stockUnit: 'tablet', ...extra }));

describe('getMedicineStock', () => {
  it('takip kapalıysa ya da hiç kurulmamışsa stok yoktur', () => {
    expect(stockOf({ stockEnabled: false, stockCount: 12 })).toBeNull();
    expect(stockOf({ stockEnabled: undefined, stockCount: undefined })).toBeNull();
  });

  it('eşikte ve altında azalıyor sayılır; eşik yoksa 5', () => {
    expect(stockOf({ stockEnabled: true, stockCount: 6 })?.low).toBe(false);
    expect(stockOf({ stockEnabled: true, stockCount: 5 })?.low).toBe(true);
    expect(stockOf({ stockEnabled: true, stockCount: 9, stockThreshold: 10 })?.low).toBe(true);
  });

  it('takip açık ama sayı yoksa bitmiş sayılır', () => {
    expect(stockOf({ stockEnabled: true, stockCount: undefined })).toMatchObject({
      count: 0,
      low: true,
    });
  });

  it('duraklatılan ilaç ve takip ayarı olmayan eski kayıt uyarı üretmez', () => {
    expect(stockOf({ stockEnabled: true, stockCount: 1, isActive: false })?.low).toBe(false);
    expect(stockOf({ stockEnabled: undefined, stockCount: 1 })).toMatchObject({
      count: 1,
      low: false,
    });
  });
});
