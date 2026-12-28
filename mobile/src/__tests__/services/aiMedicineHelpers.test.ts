/**
 * aiMedicineHelpers testleri.
 */

import {
  createMedicineInfoPrompt,
  extractJsonBlock,
  safeParseAiJson,
  parseNameSearchResponse,
  // Sprint 8.1: Backward compat alias'lar
  createInfoPrompt,
  parseProspectusResponse,
} from '../../services/aiMedicineHelpers';

describe('createMedicineInfoPrompt', () => {
  it('includes medicine name only', () => {
    const prompt = createMedicineInfoPrompt('Aspirin');
    expect(prompt).toContain('Aspirin');
  });

  it('includes dosage when provided', () => {
    const prompt = createMedicineInfoPrompt('Parol', '500mg');
    expect(prompt).toContain('Parol');
    expect(prompt).toContain('500mg');
  });
});

describe('extractJsonBlock', () => {
  it('returns the JSON portion from response with prefix text', () => {
    const text = 'Here is the response: {"found": true, "medicine": "Aspirin"}';
    expect(extractJsonBlock(text)).toBe('{"found": true, "medicine": "Aspirin"}');
  });

  it('returns null when no JSON block', () => {
    expect(extractJsonBlock('plain text without JSON')).toBeNull();
  });

  it('handles multiline JSON', () => {
    const text = 'prefix\n{\n  "a": 1,\n  "b": 2\n} suffix';
    const result = extractJsonBlock(text);
    expect(result).toBe('{\n  "a": 1,\n  "b": 2\n}');
  });
});

describe('safeParseAiJson', () => {
  it('parses valid JSON', () => {
    const result = safeParseAiJson<{ a: number }>('{"a": 1}');
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.a).toBe(1);
  });

  it('returns error for invalid JSON', () => {
    const result = safeParseAiJson('not json');
    expect(result.ok).toBe(false);
  });

  it('returns error when no JSON block', () => {
    const result = safeParseAiJson('text without json');
    expect(result.ok).toBe(false);
  });
});

describe('parseNameSearchResponse', () => {
  it('parses successful response', () => {
    const response =
      '{"found": true, "confidence": 80, "medicine": {"name": "Parol", "dosage": "500mg", "form": "tablet", "manufacturer": "Atabay"}}';
    const result = parseNameSearchResponse(response, 'gemini');
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.medicine?.name).toBe('Parol');
      expect(result.confidence).toBe(80);
    }
  });

  it('returns failure for invalid JSON', () => {
    const result = parseNameSearchResponse('not json', 'gemini');
    expect(result.success).toBe(false);
  });
});

describe('AI aramasında ilaç formu', () => {
  it.each([
    ['suppository', 'suppository'],
    ['Film Tablet', 'tablet'],
    ['şampuan', 'other'],
    [null, 'other'],
  ])('%p → %s', (form, expected) => {
    const response = JSON.stringify({ found: true, medicine: { name: 'Xyz', form } });
    expect(parseNameSearchResponse(response, 'gemini').medicine?.form).toBe(expected);
  });
});

describe('Sprint 8.1: Backward compat aliases', () => {
  it('createInfoPrompt is alias for createMedicineInfoPrompt', () => {
    const prompt = createInfoPrompt('Aspirin');
    expect(prompt).toContain('Aspirin');
  });

  it('parseProspectusResponse is alias for parseNameSearchResponse', () => {
    const result = parseProspectusResponse('{"found": false}', 'test');
    expect(result.success).toBe(false);
  });
});

describe('Sprint 16.4: parseNameSearchResponse alias', () => {
  it('parseProspectusResponse = parseNameSearchResponse (referans equality)', () => {
    // Sprint 8.1 backward-compat alias
    const {
      parseProspectusResponse,
      parseNameSearchResponse,
    } = require('../../services/aiMedicineHelpers');
    expect(parseProspectusResponse).toBe(parseNameSearchResponse);
  });
});
