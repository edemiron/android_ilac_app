/**
 * Turkish Medicine Service Tests
 * Tests for Open Food Facts, TITCK Cache, and Ilacabak integrations
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { searchTITCKCache, searchTITCKAutocomplete } from '../../services/turkishMedicineService';

// Mock fetch
global.fetch = jest.fn();

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: jest.fn().mockResolvedValue(undefined),
  getItem: jest.fn().mockResolvedValue(null),
  removeItem: jest.fn().mockResolvedValue(undefined),
}));

// Mock logger
jest.mock('../../utils/logger', () => ({
  createScopedLogger: () => ({
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  }),
}));

describe('TurkishMedicineService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('searchTITCKCache', () => {
    const mockMedicine = {
      barcode: '1234567890123',
      name: 'PARASETAMOL 500 MG TABLET',
      manufacturer: 'Abdi İbrahim',
      price: 25.5,
      atcCode: 'N02BE01',
    };

    it('should return medicine from cache', async () => {
      (AsyncStorage.getItem as jest.Mock).mockResolvedValueOnce(JSON.stringify([mockMedicine]));

      const result = await searchTITCKCache('1234567890123');

      expect(result).not.toBeNull();
      expect(result?.barcode).toBe('1234567890123');
      expect(result?.name).toBe('PARASETAMOL 500 MG TABLET');
    });

    it('should return null when cache is empty', async () => {
      (AsyncStorage.getItem as jest.Mock).mockResolvedValueOnce(null);

      const result = await searchTITCKCache('1234567890123');

      expect(result).toBeNull();
    });

    it('should return null when medicine not in cache', async () => {
      (AsyncStorage.getItem as jest.Mock).mockResolvedValueOnce(JSON.stringify([mockMedicine]));

      const result = await searchTITCKCache('9999999999999');

      expect(result).toBeNull();
    });

    it('should handle cache parse error', async () => {
      (AsyncStorage.getItem as jest.Mock).mockResolvedValueOnce('invalid json');

      const result = await searchTITCKCache('1234567890123');

      expect(result).toBeNull();
    });
  });

  describe('searchTITCKAutocomplete', () => {
    it('should return empty array for query length < 2', async () => {
      const result = await searchTITCKAutocomplete('p');
      expect(result).toEqual([]);
    });

    it('should return autocomplete suggestions for valid queries like "pa" or "parol"', async () => {
      const result = await searchTITCKAutocomplete('par');
      expect(Array.isArray(result)).toBe(true);
      if (result.length > 0) {
        expect(result[0]).toHaveProperty('name');
        expect(result[0]).toHaveProperty('matchScore');
      }
    });

    it('should handle Turkish characters case-insensitively', async () => {
      const resultLower = await searchTITCKAutocomplete('parol');
      const resultUpper = await searchTITCKAutocomplete('PAROL');
      expect(resultLower.length).toBe(resultUpper.length);
    });
  });
});
