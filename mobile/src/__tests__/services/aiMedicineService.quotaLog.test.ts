/**
 * AI günlük kotası dolduğunda (`functions/resource-exhausted`) istemci log
 * seviyesi warn olur; diğer hatalar error kalır. Her iki durumda da çağıran
 * akış bozulmaz: sonuç `success: false` (genel hata akışı).
 */

const mockCallable = jest.fn();

jest.mock('firebase/app', () => ({ getApp: jest.fn(() => ({})) }));
jest.mock('firebase/functions', () => ({
  getFunctions: jest.fn(() => ({})),
  httpsCallable: jest.fn(() => mockCallable),
}));
jest.mock('../../utils/logger', () => {
  const log = { debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn() };
  return { createScopedLogger: () => log, __log: log };
});

import { searchMedicineByNameAI } from '../../services/aiMedicineService';
import { grantConsent } from '../helpers/consent';

const mockLog = (require('../../utils/logger') as { __log: Record<string, jest.Mock> }).__log;

beforeEach(() => grantConsent('ai'));

describe('aiMedicineService — günlük kota hatası', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('functions/resource-exhausted → warn (error DEĞİL) ve success:false döner', async () => {
    mockCallable.mockRejectedValueOnce(
      Object.assign(new Error('quota'), { code: 'functions/resource-exhausted' })
    );

    const result = await searchMedicineByNameAI('Parol');

    expect(result.success).toBe(false);
    expect(mockLog.warn).toHaveBeenCalledTimes(1);
    expect(mockLog.error).not.toHaveBeenCalled();
  });

  it('başka bir hata → error seviyesi ve success:false (davranış değişmez)', async () => {
    mockCallable.mockRejectedValueOnce(
      Object.assign(new Error('boom'), { code: 'functions/internal' })
    );

    const result = await searchMedicineByNameAI('Parol');

    expect(result.success).toBe(false);
    expect(mockLog.error).toHaveBeenCalledTimes(1);
    expect(mockLog.warn).not.toHaveBeenCalled();
  });
});
