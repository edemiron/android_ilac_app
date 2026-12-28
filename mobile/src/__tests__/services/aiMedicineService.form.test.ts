/**
 * AI fotoğraf tanıma — yanıttaki form her zaman listedeki bir koda çevrilir.
 *
 * Kilitlenen hata: serbest metin ("film tablet") olduğu gibi kaydediliyordu; seçicide hiçbir form
 * işaretli görünmüyor ve o ilacı içeren yedek tümüyle reddediliyordu.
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
import { MEDICINE_FORMS } from '../../utils/medicineForms';
import { grantConsent } from '../helpers/consent';

const respondWith = (payload: unknown) =>
  mockCallable.mockResolvedValue({
    data: { success: true, result: JSON.stringify(payload) },
  });

const batchForm = async (form: unknown) => {
  respondWith({ medicines: [{ name: 'Xyz', dosage: '500mg', form }] });
  return (await recognizeMultipleMedicineBoxesPhotoAI('b64')).medicines[0].form;
};

const singleForm = async (form: unknown) => {
  respondWith({ name: 'Xyz', dosage: '500mg', form });
  return (await recognizeMedicineBoxPhotoAI('b64')).form;
};

beforeEach(() => grantConsent('ai'));

describe('AI fotoğraf tanıma — ilaç formu', () => {
  beforeEach(() => mockCallable.mockReset());

  it.each(MEDICINE_FORMS.map(form => [form]))('listedeki kod korunur: %s', async form => {
    expect(await batchForm(form)).toBe(form);
    expect(await singleForm(form)).toBe(form);
  });

  it.each([
    ['Film Kaplı Tablet', 'tablet'],
    ['ŞURUP', 'syrup'],
    ['göz damlası', 'drops'],
    ['ampul', 'injection'],
    ['merhem', 'cream'],
    ['saşe', 'powder'],
    ['fitil', 'suppository'],
    ['transdermal bant', 'patch'],
  ])('serbest metin koda çevrilir: %s → %s', async (text, form) => {
    expect(await batchForm(text)).toBe(form);
    expect(await singleForm(text)).toBe(form);
  });

  it('tanınmayan form "Diğer" olur, tablet diye tahmin edilmez', async () => {
    expect(await batchForm('şampuan')).toBe('other');
    expect(await singleForm('şampuan')).toBe('other');
  });

  it.each([[undefined], [null], [''], [5], [['tablet']]])(
    'form %p ise: toplu tanımada "Diğer", tek kutuda boş (ekrandaki seçim korunur)',
    async form => {
      expect(await batchForm(form)).toBe('other');
      expect(await singleForm(form)).toBeUndefined();
    }
  );

  it.each([
    ['toplu', recognizeMultipleMedicineBoxesPhotoAI],
    ['tek kutu', recognizeMedicineBoxPhotoAI],
  ])('%s istemi listedeki bütün kodları verir, formu örnekle dayatmaz', async (_ad, call) => {
    respondWith({ medicines: [] });
    await call('b64');
    const { prompt } = mockCallable.mock.calls[0][0] as { prompt: string };
    MEDICINE_FORMS.forEach(form => expect(prompt).toContain(`"${form}"`));
    expect(prompt).not.toContain('"form": "tablet"');
  });
});
