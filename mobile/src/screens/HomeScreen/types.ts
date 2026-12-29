/** Bugün ekranının paylaşılan tip ve sabitleri. */
import type { DayReminder } from '../../stores/helpers/dayReminders';

export type TodayReminder = DayReminder;

/** Günün dört gözü. */
export type TimeSlotKey = 'morning' | 'noon' | 'evening' | 'night';

export const SNOOZE_OPTIONS = [5, 10, 15, 30] as const;

/** Kolay Mod'da erteleme tek dokunuştur, süre sorulmaz. */
export const SENIOR_SNOOZE_MINUTES = 15;
