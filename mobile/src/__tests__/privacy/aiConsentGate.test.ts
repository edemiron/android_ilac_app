/* global __dirname */
/**
 * Rıza yokken hiçbir yol Gemini'ye istek ATMAZ.
 */
import * as fs from 'fs';
import * as path from 'path';

const mockCallable = jest.fn();
const mockHttpsCallable = jest.fn((..._args: unknown[]) => mockCallable);
jest.mock('firebase/app', () => ({ getApp: jest.fn(() => ({})) }));
jest.mock('firebase/functions', () => ({
  getFunctions: jest.fn(() => ({})),
  httpsCallable: (...args: unknown[]) => mockHttpsCallable(...args),
}));

import * as ai from '../../services/aiMedicineService';
import {
  __reloadConsentsForTests,
  setActiveConsentUser,
  setConsent,
} from '../../stores/consentStore';
import { grantConsent } from '../helpers/consent';

/** Dosyadaki TÜM dışa açık çağrılar; yenisi eklenirse aşağıdaki test listeyi zorlar. */
const CALLS: Record<string, () => Promise<unknown>> = {
  searchMedicineByBarcodeAI: () => ai.searchMedicineByBarcodeAI('8699546090011'),
  searchMedicineByNameAI: () => ai.searchMedicineByNameAI('Parol'),
  getMedicineInfoAI: () => ai.getMedicineInfoAI('Parol', '500 mg'),
  searchMedicineByBarcodeAIService: () => ai.searchMedicineByBarcodeAIService('8699546090011'),
  searchMedicineByNameAIService: () => ai.searchMedicineByNameAIService('Parol'),
  getMedicineInfoAIService: () => ai.getMedicineInfoAIService('Parol', '500 mg'),
  recognizeMedicineBoxPhotoAI: () => ai.recognizeMedicineBoxPhotoAI('Zm90bw=='),
  recognizeMultipleMedicineBoxesPhotoAI: () => ai.recognizeMultipleMedicineBoxesPhotoAI('Zm90bw=='),
  analyzeClinicalAndFoodInteractionsWithAI: () =>
    ai.analyzeClinicalAndFoodInteractionsWithAI([{ name: 'Parol' }, { name: 'Coraspin' }]),
};

describe('Gemini rıza kapısı', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCallable.mockResolvedValue({ data: { success: true, result: '{}' } });
    __reloadConsentsForTests();
    setActiveConsentUser('test-user');
  });

  it('dışa açık her yapay zekâ çağrısı bu testte sayılıyor', () => {
    const exported = Object.entries(ai)
      .filter(([name, value]) => typeof value === 'function' && name !== 'AiConsentRequiredError')
      .map(([name]) => name)
      .sort();
    expect(exported).toEqual(Object.keys(CALLS).sort());
  });

  it.each(Object.keys(CALLS))('%s: karar verilmemişken istek atılmaz', async name => {
    await CALLS[name]().catch(() => undefined);
    expect(mockHttpsCallable).not.toHaveBeenCalled();
    expect(mockCallable).not.toHaveBeenCalled();
  });

  it.each(Object.keys(CALLS))('%s: rıza geri alındıktan sonra istek atılmaz', async name => {
    await setConsent('ai', 'test-user', true);
    await setConsent('ai', 'test-user', false);
    await CALLS[name]().catch(() => undefined);
    expect(mockCallable).not.toHaveBeenCalled();
  });

  it.each(Object.keys(CALLS))('%s: rıza varken istek atılır', async name => {
    grantConsent('ai');
    await CALLS[name]().catch(() => undefined);
    expect(mockCallable).toHaveBeenCalledTimes(1);
  });

  it('eşitleme rızası yapay zekâ rızası yerine geçmez', async () => {
    grantConsent('cloudSync');
    await ai.recognizeMedicineBoxPhotoAI('Zm90bw==');
    expect(mockCallable).not.toHaveBeenCalled();
  });

  it('rıza eksikliği "yanıt alınamadı" hatasından ayrı söylenir', async () => {
    const result = await ai.recognizeMedicineBoxPhotoAI('Zm90bw==');
    expect(result).toMatchObject({
      success: false,
      error: new ai.AiConsentRequiredError().message,
    });
  });

  it('Gemini fonksiyonunu çağıran tek dosya aiMedicineService (kapı atlanamaz)', () => {
    const root = path.resolve(__dirname, '../..');
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.name === '__tests__' || entry.name === 'assets') continue;
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.tsx?$/.test(entry.name)) {
          const code = fs.readFileSync(full, 'utf8');
          if (/['"]gemini(Generate|Search)['"]|generativelanguage\.googleapis/.test(code)) {
            offenders.push(path.relative(root, full).replace(/\\/g, '/'));
          }
        }
      }
    };
    walk(root);
    expect(offenders).toEqual(['services/aiMedicineService.ts']);

    const service = fs.readFileSync(path.join(root, 'services/aiMedicineService.ts'), 'utf8');
    expect(service.match(/httpsCallable</g)).toHaveLength(1);
    expect(service.indexOf('isAiAllowed()')).toBeLessThan(service.indexOf('httpsCallable<'));
  });
});
