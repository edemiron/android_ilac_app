import type { DayDose, DaySlot, DaySummary } from '../HomeScreen/dayBox';

export const CALENDAR_VIEWS = ['week', 'month', 'report'] as const;
export type CalendarView = (typeof CALENDAR_VIEWS)[number];

export interface CalendarDay {
  /** `yyyy-MM-dd`. */
  key: string;
  date: Date;
  isToday: boolean;
  isFuture: boolean;
  doses: DayDose[];
  slots: DaySlot[];
  summary: DaySummary;
}
