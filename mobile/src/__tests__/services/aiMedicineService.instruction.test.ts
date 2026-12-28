/**
 * AI fotoğraf tanıma — kutuda/reçetede yazmayan talimat uydurulmaz.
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

const lastPrompt = () => (mockCallable.mock.calls[0][0] as { prompt: string }).prompt;

beforeEach(() => grantConsent('ai'));

describe('AI fotoğraf tanıma — kullanım talimatı', () => {
  beforeEach(() => mockCallable.mockReset());

  it.each([[undefined], [null], ['null'], ['unknown'], ['tok karnına'], [5]])(
    'toplu tanıma: talimat %p ise boş kalır',
    async instructions => {
      respondWith({ medicines: [{ name: 'Parol', dosage: '500mg', instructions }] });
      const res = await recognizeMultipleMedicineBoxesPhotoAI('b64');
      expect(res.medicines).toHaveLength(1);
      expect(res.medicines[0].instructions).toBeUndefined();
    }
  );

  it('toplu tanıma: açıkça okunan talimat korunur', async () => {
    respondWith({ medicines: [{ name: 'Parol', dosage: '500mg', instructions: 'after_meal' }] });
    const res = await recognizeMultipleMedicineBoxesPhotoAI('b64');
    expect(res.medicines[0].instructions).toBe('after_meal');
  });

  it('tek kutu: null boş kalır, geçerli kod korunur', async () => {
    respondWith({ name: 'Parol', instructions: null });
    expect((await recognizeMedicineBoxPhotoAI('b64')).instructions).toBeUndefined();
    respondWith({ name: 'Parol', instructions: 'after_meal' });
    expect((await recognizeMedicineBoxPhotoAI('b64')).instructions).toBe('after_meal');
  });

  it.each([
    ['toplu', recognizeMultipleMedicineBoxesPhotoAI],
    ['tek kutu', recognizeMedicineBoxPhotoAI],
  ])('%s istemi örnek olarak "after_meal" vermez, yazmıyorsa null ister', async (_ad, call) => {
    respondWith({ medicines: [] });
    await call('b64');
    expect(lastPrompt()).toContain('"instructions": null');
    expect(lastPrompt()).not.toContain('"instructions": "after_meal"');
  });
});
