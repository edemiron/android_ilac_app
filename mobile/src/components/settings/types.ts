import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import { ThemeColors } from '../../contexts/ThemeContext';
import { Language, TranslationKey } from '../../contexts/LanguageContext';

export interface SettingIconProps {
  name: string;
  destructive?: boolean;
}

export interface SettingRowProps {
  /** Ionicons adı; satırda çizgisel (outline) biçimi kullanılır. */
  icon: string;
  label: string;
  /** İkinci satır: ayarın şimdiki değeri ya da sonucu. */
  description?: string;
  /** Satır sonunda kısa değer (saat, yüzde). */
  value?: string;
  onPress?: () => void;
  rightElement?: ReactNode;
  showChevron?: boolean;
  chevronDirection?: 'forward' | 'up' | 'down';
  /** Yıkıcı satır (hesabı sil, oturumu kapat): ikon ve etiket kırmızı. */
  destructive?: boolean;
}

export interface SettingsSectionProps {
  title?: string;
  description?: string;
  children: ReactNode;
}

export interface SettingsContextData {
  colors: ThemeColors;
  isDark: boolean;
  language: Language;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
  styles: ReturnType<typeof StyleSheet.create>;
}

export interface TimePickerState {
  showWakeUpPicker: boolean;
  showSleepPicker: boolean;
  showQuietStartPicker: boolean;
  showQuietEndPicker: boolean;
}

export interface DropdownPickerState {
  showThemePicker: boolean;
  showLanguagePicker: boolean;
  showSnoozePicker: boolean;
}

export interface Settings {
  wakeUpTime: string;
  sleepTime: string;
  vibrationEnabled: boolean;
  fullScreenAlarmEnabled: boolean;
  alarmModeEnabled?: boolean;
  alarmVolume?: number;
  snoozeDuration?: number;
  maxSnoozeCount?: number;
  quietHoursEnabled?: boolean;
  quietHoursStart?: string;
  quietHoursEnd?: string;
  conflictIntervalMinutes?: number;
  // Sprint 1: persistent notification alanlari eklendi
  persistentNotificationEnabled?: boolean;
  persistentNotificationDuration?: number;
  ttsEnabled?: boolean;
  ttsVolume?: number;
  ttsRepeatCount?: number;
  ttsSpeechRate?: number;
  ttsSpeakMedicineName?: boolean;
  ttsSpeakDosage?: boolean;
  ttsSpeakInstructions?: boolean;
}
