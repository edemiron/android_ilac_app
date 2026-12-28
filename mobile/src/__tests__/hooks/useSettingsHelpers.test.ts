/**
 * hooks/useSettingsHelpers testleri.
 */

import {
  parseTimeToDate,
  togglePickerVisibility,
  closePickerVisibility,
  SETTING_TO_PICKER_MAP,
  isValidTimeFormat,
} from '../../hooks/useSettingsHelpers';

describe('parseTimeToDate', () => {
  it('parses HH:mm into Date with today date', () => {
    const result = parseTimeToDate('14:30');
    expect(result.getHours()).toBe(14);
    expect(result.getMinutes()).toBe(30);
  });

  it('handles 00:00 edge case', () => {
    const result = parseTimeToDate('00:00');
    expect(result.getHours()).toBe(0);
    expect(result.getMinutes()).toBe(0);
  });

  it('handles 23:59 edge case', () => {
    const result = parseTimeToDate('23:59');
    expect(result.getHours()).toBe(23);
    expect(result.getMinutes()).toBe(59);
  });
});

describe('togglePickerVisibility', () => {
  it('flips closed picker to open', () => {
    const result = togglePickerVisibility({ showWakeUpPicker: false }, 'showWakeUpPicker');
    expect(result.showWakeUpPicker).toBe(true);
  });

  it('flips open picker to closed', () => {
    const result = togglePickerVisibility({ showWakeUpPicker: true }, 'showWakeUpPicker');
    expect(result.showWakeUpPicker).toBe(false);
  });

  it('does not mutate original state', () => {
    const original = { showWakeUpPicker: false };
    togglePickerVisibility(original, 'showWakeUpPicker');
    expect(original.showWakeUpPicker).toBe(false);
  });
});

describe('closePickerVisibility', () => {
  it('sets picker visibility to false', () => {
    type PickerKey = 'showWakeUpPicker' | 'showSleepPicker';
    const state: Record<PickerKey, boolean> = {
      showWakeUpPicker: true,
      showSleepPicker: true,
    };
    const result = closePickerVisibility<'showWakeUpPicker' | 'showSleepPicker'>(
      state,
      'showWakeUpPicker'
    );
    expect(result.showWakeUpPicker).toBe(false);
    expect(result.showSleepPicker).toBe(true); // other untouched
  });
});

describe('SETTING_TO_PICKER_MAP', () => {
  it('maps all time settings to picker keys', () => {
    expect(SETTING_TO_PICKER_MAP.wakeUpTime).toBe('showWakeUpPicker');
    expect(SETTING_TO_PICKER_MAP.sleepTime).toBe('showSleepPicker');
    expect(SETTING_TO_PICKER_MAP.quietHoursStart).toBe('showQuietStartPicker');
    expect(SETTING_TO_PICKER_MAP.quietHoursEnd).toBe('showQuietEndPicker');
  });
});

describe('Sprint 10.2: isValidTimeFormat', () => {
  it('accepts HH:mm', () => {
    expect(isValidTimeFormat('08:00')).toBe(true);
    expect(isValidTimeFormat('23:59')).toBe(true);
  });

  it('rejects invalid formats', () => {
    expect(isValidTimeFormat('8:00')).toBe(false);
    expect(isValidTimeFormat('25:00')).toBe(false);
    expect(isValidTimeFormat('not-a-time')).toBe(false);
    expect(isValidTimeFormat(null)).toBe(false);
  });
});
