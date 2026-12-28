/**
 * useSettingsScreen test data + pure helpers.
 *
 * Sprint 5.2: useSettingsScreen.ts (766 satir) hook'unu pure helper'lara
 * boluyor — test verileri ve time/setting manipulators.
 */

/**
 * Test medicine data (settings test scenario'lari icin).
 */
export const TEST_MEDICINE_NAMES = [
  'Aspirin',
  'Parol',
  'Vitamin D',
  'Ibuprofen',
  'Augmentin',
  'Glucophage',
] as const;

export const TEST_MEDICINE_DOSES = ['100mg', '500mg', '1000mg', '5ml', '1 tablet'] as const;

export const TEST_INSTRUCTIONS = [
  'before_meal',
  'after_meal',
  'with_meal',
  'empty_stomach',
  'before_sleep',
] as const;

export type SettingsPickerKey =
  | 'showWakeUpPicker'
  | 'showSleepPicker'
  | 'showThemePicker'
  | 'showLanguagePicker'
  | 'showLayoutPicker'
  | 'showSnoozePicker'
  | 'showSnoozeCountPicker'
  | 'showVolumePicker'
  | 'showSoundPicker'
  | 'showQuietStartPicker'
  | 'showQuietEndPicker'
  | 'showConflictIntervalPicker';

/**
 * Map setting key -> picker visibility key.
 */
export const SETTING_TO_PICKER_MAP: Record<string, SettingsPickerKey> = {
  wakeUpTime: 'showWakeUpPicker',
  sleepTime: 'showSleepPicker',
  quietHoursStart: 'showQuietStartPicker',
  quietHoursEnd: 'showQuietEndPicker',
};

export type TimeSettingKey = keyof typeof SETTING_TO_PICKER_MAP;

/**
 * "HH:mm" formatli string -> Date (bugunun tarihi uzerinden saat olarak) parse.
 */
export function parseTimeToDate(timeStr: string, referenceDate: Date = new Date()): Date {
  const [hours, minutes] = timeStr.split(':').map(Number);
  const date = new Date(referenceDate);
  date.setHours(hours, minutes, 0, 0);
  return date;
}

/**
 * Picker visibility toggle (immutable update).
 */
export function togglePickerVisibility<K extends string>(
  state: Record<K, boolean>,
  key: K
): Record<K, boolean> {
  return { ...state, [key]: !state[key] };
}

/**
 * Picker visibility close (set false).
 */
export function closePickerVisibility<K extends string>(
  state: Record<K, boolean>,
  key: K
): Record<K, boolean> {
  return { ...state, [key]: false };
}

// =============================================================================
// Sprint 10.2: Settings validation helper'lari.
// Theme, language, snooze duration gibi ayar degerleri icin tip-guvenli
// validation. UI/Form state'den gelen raw string/number input'u temizler.
// =============================================================================

/**
 * Wake up / sleep time HH:mm formatinda mi?
 */
export function isValidTimeFormat(time: unknown): boolean {
  if (typeof time !== 'string') return false;
  return /^\d{2}:\d{2}$/.test(time) && isValidClockTimeLocal(time);
}

/**
 * Local time-range validator (00:00-23:59) — inline (Sprint 10.2).
 */
function isValidClockTimeLocal(time: string): boolean {
  const parts = time.split(':').map(Number);
  const hours = parts[0] ?? 0;
  const minutes = parts[1] ?? 0;
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return false;
  return hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59;
}

// =============================================================================
// Sprint 12.2: useSettingsScreen i18n helper'lari helpers'a tasindi.
// =============================================================================

/**
 * Tema lokalize label uret (TR/EN).
 * 'light' -> 'Aydinlik', 'dark' -> 'Karanlik', 'system' -> 'Sistem'.
 */
export function getLocalizedThemeLabel(theme: string, language: 'tr' | 'en' = 'tr'): string {
  const labels: Record<string, Record<string, string>> = {
    tr: { light: 'Aydınlık', dark: 'Karanlık', system: 'Sistem' },
    en: { light: 'Light', dark: 'Dark', system: 'System' },
  };
  return labels[language]?.[theme] ?? theme;
}

/**
 * Dil lokalize label uret (TR/EN).
 */
export function getLocalizedLanguageLabel(language: 'tr' | 'en'): string {
  return language === 'tr' ? 'Türkçe' : 'English';
}

/**
 * Çıkış onayının metni. Çıkış telefondaki veriyi siler; eşitleme kapalıysa (rıza yok ya da
 * misafir) bulutta kopya yoktur ve bu, verinin TEK kopyasıdır. Kullanıcı bunu bilmeden
 * çıkmamalı.
 */
export function logoutMessage(hasCloudCopy: boolean, isTr: boolean): string {
  if (hasCloudCopy) {
    return isTr
      ? 'Hesabınızdan çıkış yapmak istediğinize emin misiniz?'
      : 'Are you sure you want to logout?';
  }
  return isTr
    ? 'Bulut eşitlemesi kapalı olduğu için ilaçlarınızın ve doz geçmişinizin güncel hâli yalnız bu telefonda. Çıkış yaparsanız KALICI olarak silinir ve alarmlarınız çalmaz.\n\nSaklamak için önce Ayarlar → Yedekle ve aktar ile dosyaya kaydedin.'
    : 'Cloud sync is off, so the current state of your medicines and dose history exists only on this phone. If you log out it is PERMANENTLY deleted and your alarms will not ring.\n\nTo keep it, first save a file with Settings → Back up and export.';
}
