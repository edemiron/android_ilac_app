/**
 * AI fotoğraf tanıma — günlük doz sayısı, ad ve doz metni doğrulanır.
 *
 * Kilitlenen hatalar: 0,5 / 30 gibi bir sayı kayda ham geçiyordu (yedek reddediliyor, 30
 * hatırlatma kuruluyordu); sayı olarak gelen doz ekranı düşürüyordu.
 */
const mockCallable = jest.fn();

jest.mock('firebase/app', () => ({ getApp: jest.fn(() => ({})) }));
jest.mock('firebase/functions', () => ({
  getFunctions: jest.fn(() => ({})),
  httpsCallable: jest.fn(() => (params: unknown) => mockCallable(params)),
}));
jest.mock('../../utils/logger', () => ({
  createScopedLogger: () => ({
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  }),
}));

import {
  recognizeMedicineBoxPhotoAI,
  recognizeMultipleMedicineBoxesPhotoAI,
} from '../../services/aiMedicineService';
import { grantConsent } from '../helpers/consent';

const respondWith = (payload: unknown) =>
  mockCallable.mockResolvedValue({
    data: { success: true, result: JSON.stringify(payload) },
  });

const batchOf = async (medicine: Record<string, unknown>) => {
  respondWith({ medicines: [{ name: 'Xyz', dosage: '500mg', ...medicine }] });
  return (await recognizeMultipleMedicineBoxesPhotoAI('b64')).medicines[0];
};

const singleOf = async (medicine: Record<string, unknown>) => {
  respondWith({ name: 'Xyz', dosage: '500mg', ...medicine });
  return recognizeMedicineBoxPhotoAI('b64');
};

beforeEach(() => grantConsent('ai'));

describe('AI fotoğraf tanıma — günlük doz sayısı', () => {
  beforeEach(() => mockCallable.mockReset());

  it.each([
    [1, 1],
    [4, 4],
    [24, 24],
    ['3', 3],
  ])('geçerli sayı korunur: %p', async (value, expected) => {
    expect((await batchOf({ frequency: value })).frequency).toBe(expected);
  });

  it.each([[0.5], [2.5], [30], [-1], [0], [100000], [null], [undefined], ['3x1'], [''], [true]])(
    '%p 1 sayılmaz, okunamadı sayılır',
    async value => {
      expect((await batchOf({ frequency: value })).frequency).toBeUndefined();
    }
  );

  it('istem örnek sayı vermez, yazmıyorsa null ister', async () => {
    respondWith({ medicines: [] });
    await recognizeMultipleMedicineBoxesPhotoAI('b64');
    const { prompt } = mockCallable.mock.calls[0][0] as { prompt: string };
    expect(prompt).toContain('"frequency": null');
    expect(prompt).toContain('"frequency" yalnız fotoğrafta AÇIKÇA yazıyorsa');
    expect(prompt).not.toContain('günde kaç kez alınması gerektiğini çıkar');
    expect(prompt).not.toMatch(/"frequency": \d/);
  });
});

describe('AI fotoğraf tanıma — bozuk kayıtlar', () => {
  beforeEach(() => mockCallable.mockReset());

  it('listedeki boş kayıt diğer ilaçları düşürmez', async () => {
    respondWith({ medicines: [null, { name: 'Parol' }, 'metin'] });
    const result = await recognizeMultipleMedicineBoxesPhotoAI('b64');
    expect(result.success).toBe(true);
    expect(result.medicines.map(m => m.name)).toEqual(['Parol']);
  });

  it.each([
    [true, true],
    [false, false],
    ['false', false],
    [undefined, false],
  ])('hayati ilaç işareti yalnız true ise konur: %p → %p', async (value, expected) => {
    expect((await batchOf({ isCritical: value })).isCritical).toBe(expected);
  });
});

describe('AI fotoğraf tanıma — ad ve doz metni', () => {
  beforeEach(() => mockCallable.mockReset());

  it('sayı olarak gelen değer metne çevrilir', async () => {
    expect(await singleOf({ name: 112, dosage: 500 })).toMatchObject({
      name: '112',
      dosage: '500',
    });
    expect(await batchOf({ name: 112, dosage: 500 })).toMatchObject({ name: '112', dosage: '500' });
  });

  it('çok uzun metin yedeğin kabul ettiği uzunluğa kısaltılır', async () => {
    const long = { name: 'A'.repeat(250), dosage: 'B'.repeat(150) };
    for (const result of [await singleOf(long), await batchOf(long)]) {
      expect(result.name).toHaveLength(200);
      expect(result.dosage).toHaveLength(100);
    }
  });

  it.each([[null], [''], ['   '], [{}]])('metin olmayan değer (%p) boş sayılır', async value => {
    const single = await singleOf({ name: value, dosage: value });
    expect([single.name, single.dosage]).toEqual([undefined, undefined]);
    expect(await batchOf({ name: value, dosage: value })).toMatchObject({
      name: 'İlaç',
      dosage: '1 doz',
    });
  });
});
