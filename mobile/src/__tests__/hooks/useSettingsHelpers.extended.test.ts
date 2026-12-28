/**
 * useSettingsHelpers ek testleri (Sprint 12.2 + onceki Sprint'ler).
 * useSettingsHelpers i18n normalization helper'lari.
 */

import { getLocalizedThemeLabel, getLocalizedLanguageLabel } from '../../hooks/useSettingsHelpers';

describe('Sprint 12.2: getLocalizedThemeLabel', () => {
  it('returns Turkish labels', () => {
    expect(getLocalizedThemeLabel('light', 'tr')).toBe('Aydınlık');
    expect(getLocalizedThemeLabel('dark', 'tr')).toBe('Karanlık');
    expect(getLocalizedThemeLabel('system', 'tr')).toBe('Sistem');
  });

  it('returns English labels', () => {
    expect(getLocalizedThemeLabel('light', 'en')).toBe('Light');
    expect(getLocalizedThemeLabel('dark', 'en')).toBe('Dark');
    expect(getLocalizedThemeLabel('system', 'en')).toBe('System');
  });

  it('returns raw value for unknown theme', () => {
    expect(getLocalizedThemeLabel('rainbow', 'tr')).toBe('rainbow');
  });

  it('defaults to Turkish when language omitted', () => {
    expect(getLocalizedThemeLabel('light')).toBe('Aydınlık');
  });
});

describe('Sprint 12.2: getLocalizedLanguageLabel', () => {
  it('returns Turkish for tr', () => {
    expect(getLocalizedLanguageLabel('tr')).toBe('Türkçe');
  });

  it('returns English for en', () => {
    expect(getLocalizedLanguageLabel('en')).toBe('English');
  });
});
