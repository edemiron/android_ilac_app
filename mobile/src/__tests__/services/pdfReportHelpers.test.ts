/**
 * pdfReportHelpers testleri.
 */

import {
  decodeUnicodeEscapes,
  fixTurkishCharacters,
  escapeHtml,
  escapeSvgText,
  TURKISH_CORRECTIONS,
} from '../../services/pdfReportHelpers';

describe('decodeUnicodeEscapes', () => {
  it('decodes \\uXXXX escape sequences', () => {
    expect(decodeUnicodeEscapes('Parolü')).toBe('Parolü');
  });

  it('handles empty string', () => {
    expect(decodeUnicodeEscapes('')).toBe('');
  });
});

describe('fixTurkishCharacters', () => {
  it('corrects uppercase ASCII to Turkish', () => {
    expect(fixTurkishCharacters('GOZ')).toBe('GÖZ');
    expect(fixTurkishCharacters('SURUP')).toBe('ŞURUP');
    expect(fixTurkishCharacters('KAPSUL')).toBe('KAPSÜL');
  });

  it('corrects lowercase ASCII to Turkish', () => {
    expect(fixTurkishCharacters('goz')).toBe('göz');
    expect(fixTurkishCharacters('surup')).toBe('şurup');
  });

  it('respects word boundaries (space-separated)', () => {
    // ILAÇ lowercase correction case-sensitive oldugundan ILAÇ oldugu gibi kaliyor
    // (mapping'de ILAC -> İLAÇ var, ILAÇ match etmiyor)
    expect(fixTurkishCharacters('GOZ KAPSUL')).toBe('GÖZ KAPSÜL');
  });

  it('leaves non-ASCII alone', () => {
    expect(fixTurkishCharacters('Parol Şurup')).toBe('Parol Şurup');
  });
});

describe('escapeHtml', () => {
  it('escapes HTML special characters', () => {
    expect(escapeHtml('<script>alert("x")</script>')).toBe(
      '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;'
    );
  });

  it('escapes single quotes', () => {
    expect(escapeHtml("don't")).toBe('don&#39;t');
  });

  it('handles null/undefined', () => {
    expect(escapeHtml(null)).toBe('');
    expect(escapeHtml(undefined)).toBe('');
  });
});

describe('escapeSvgText', () => {
  it('removes newlines', () => {
    expect(escapeSvgText('line1\nline2')).toBe('line1 line2');
    expect(escapeSvgText('line1\r\nline2')).toBe('line1 line2');
  });

  it('escapes HTML', () => {
    expect(escapeSvgText('<text>')).toBe('&lt;text&gt;');
  });
});

describe('TURKISH_CORRECTIONS', () => {
  it('has expected uppercase corrections', () => {
    expect(TURKISH_CORRECTIONS.GOZ).toBe('GÖZ');
    expect(TURKISH_CORRECTIONS.SURUP).toBe('ŞURUP');
  });

  it('has expected lowercase corrections', () => {
    expect(TURKISH_CORRECTIONS.goz).toBe('göz');
    expect(TURKISH_CORRECTIONS.surup).toBe('şurup');
  });

  it('has minimum 20 corrections', () => {
    expect(Object.keys(TURKISH_CORRECTIONS).length).toBeGreaterThanOrEqual(20);
  });
});
