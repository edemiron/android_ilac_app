import type { ReactNode } from 'react';

export interface SettingIconProps {
  name: string;
  color?: string;
  size?: number;
  backgroundColor?: string;
}

export interface SettingRowProps {
  icon: SettingIconProps;
  label: string;
  description?: string;
  value?: string;
  onPress?: () => void;
  rightElement?: ReactNode;
  showChevron?: boolean;
  chevronDirection?: 'forward' | 'up' | 'down';
  labelColor?: string;
  chevronColor?: string;
}

export interface SettingsSectionProps {
  icon: string;
  title: string;
  description?: string;
  children: ReactNode;
  borderStyle?: object;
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
