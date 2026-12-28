import { generateId } from '../../utils/idGenerator';

describe('idGenerator utils', () => {
  describe('generateId', () => {
    it('returns a non-empty string', () => {
      const id = generateId();
      expect(typeof id).toBe('string');
      expect(id.length).toBeGreaterThan(0);
    });

    it('returns unique IDs on subsequent calls', () => {
      const ids = new Set<string>();
      for (let i = 0; i < 100; i++) {
        ids.add(generateId());
      }
      expect(ids.size).toBe(100); // Tumu farkli
    });

    it('UUID v7 format: 8-4-4-4-12 hex chars with version 7 in 3rd group', () => {
      const id = generateId();
      const uuidV7Pattern = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      expect(id).toMatch(uuidV7Pattern);
    });
  });
});
