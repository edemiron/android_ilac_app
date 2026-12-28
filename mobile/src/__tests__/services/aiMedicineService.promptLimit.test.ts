/**
 * Klinik analiz prompt'u sunucunun MAX_PROMPT_CHARS (8000) sınırını aşmamalı.
 *
 * Eskiden ilaç listesi (serbest metin `instructions` dahil) sınırsızdı; çok
 * ilaçlı bir hastada prompt 8000'i aşıp `geminiGenerate` 'invalid-argument'
 * veriyor ve MEŞRU akış sessizce kırılıyordu.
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

import { analyzeClinicalAndFoodInteractionsWithAI } from '../../services/aiMedicineService';
import { grantConsent } from '../helpers/consent';

/** Sunucudaki sınır (server/functions/aiGuard.js — aiGuard.test.ts ile kilitli). */
const SERVER_MAX_PROMPT_CHARS = 8000;

const okResponse = {
  data: { success: true, result: JSON.stringify({ overallSafetyScore: 80, summary: 'Tamam.' }) },
};

const makeMedicines = (count: number, instructionLength: number) =>
  Array.from({ length: count }, (_, i) => ({
    name: `Çok Uzun Ticari İlaç Adı ${i + 1} `.padEnd(120, 'X'),
    dosage: '1000 mg '.padEnd(80, 'd'),
    instructions: 'Yemekten sonra bol su ile alınız. '.repeat(40).slice(0, instructionLength),
    frequency: 3,
  }));

beforeEach(() => grantConsent('ai'));

describe('analyzeClinicalAndFoodInteractionsWithAI — prompt sınırı', () => {
  beforeEach(() => {
    mockCallable.mockReset();
    mockCallable.mockResolvedValue(okResponse);
  });

  it('gerçekçi EN BÜYÜK liste (60 ilaç, 1000 karakterlik talimat) sunucu sınırının altında kalır', async () => {
    const report = await analyzeClinicalAndFoodInteractionsWithAI(makeMedicines(60, 1000), 'tr');

    const { prompt } = mockCallable.mock.calls[0][0] as { prompt: string };
    expect(prompt.length).toBeLessThanOrEqual(SERVER_MAX_PROMPT_CHARS);
    expect(report.success).toBe(true);
    // Bütçeye sığmayan ilaçlar kapsamdan çıkarıldı ve KULLANICIYA söylendi.
    expect(report.analyzedMedicines.length).toBeLessThan(60);
    expect(report.analyzedMedicines.length).toBeGreaterThan(0);
    expect(report.summary).toMatch(/ilaç analize dahil edilemedi/);
  });

  it('tek ilacın dev talimatı satır başına kırpılır, ilaç yine analiz edilir', async () => {
    const report = await analyzeClinicalAndFoodInteractionsWithAI(
      [{ name: 'Aspirin', dosage: '100 mg', instructions: 'a'.repeat(20000), frequency: 1 }],
      'tr'
    );
    const { prompt } = mockCallable.mock.calls[0][0] as { prompt: string };
    expect(prompt.length).toBeLessThanOrEqual(SERVER_MAX_PROMPT_CHARS);
    expect(report.analyzedMedicines).toEqual(['Aspirin']);
    expect(report.summary).not.toMatch(/dahil edilemedi/);
  });

  it('normal liste (10 ilaç) eksiksiz analiz edilir ve not eklenmez', async () => {
    const meds = makeMedicines(10, 80).map((m, i) => ({ ...m, name: `Ilac${i}` }));
    const report = await analyzeClinicalAndFoodInteractionsWithAI(meds, 'tr');
    expect(report.analyzedMedicines).toHaveLength(10);
    expect(report.summary).toBe('Tamam.');
  });
});

describe('analyzeClinicalAndFoodInteractionsWithAI — kısmi analiz işareti', () => {
  beforeEach(() => {
    mockCallable.mockReset();
    mockCallable.mockResolvedValue(okResponse);
  });

  it('⚠️ bütçeye sığmayan ilaçlar varsa partial:true ve dışarıda kalan ilaç adları döner', async () => {
    const meds = makeMedicines(60, 1000).map((m, i) => ({ ...m, name: `Ilac${i}` }));
    const report = await analyzeClinicalAndFoodInteractionsWithAI(meds, 'tr');

    expect(report.success).toBe(true);
    expect(report.partial).toBe(true);
    const analyzed = report.analyzedMedicines;
    expect(report.omittedMedicines).toEqual(meds.slice(analyzed.length).map(m => m.name));
    expect(analyzed.length + (report.omittedMedicines?.length ?? 0)).toBe(60);
    expect(report.omittedMedicines?.length).toBeGreaterThan(0);
  });

  it('eksiksiz analizde partial/omittedMedicines YOK', async () => {
    const meds = makeMedicines(10, 80).map((m, i) => ({ ...m, name: `Ilac${i}` }));
    const report = await analyzeClinicalAndFoodInteractionsWithAI(meds, 'tr');

    expect(report.partial).toBeUndefined();
    expect(report.omittedMedicines).toBeUndefined();
  });
});
