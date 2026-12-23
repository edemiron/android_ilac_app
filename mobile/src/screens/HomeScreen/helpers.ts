/**
 * HomeScreen helpers — getRelativeTimeText gibi pure helper'lar.
 * Sprint 4.2: HomeScreen.tsx (1962 satir) modularizasyonu.
 */

import { differenceInMinutes, format } from 'date-fns';
import type { MedicineLog } from '../../types';
import type { TodayReminder } from './types';
import type { TimeSlotGroupData } from './components/TimeSlotGrid';

export interface RelativeTimeResult {
  text: string;
  isNow: boolean;
  isPast: boolean;
  minutesDiff: number;
}

/**
 * Reminder time'a gore insan-okur-dostu relatif zaman etiketi uretir.
 * Ornekler: "5 dk once", "in 10 min", "Simdi" / "Now", "Aldi" / "Taken".
 */
export function getRelativeTimeText(
  reminderTime: string,
  language: string,
  log?: MedicineLog,
  nowOverride?: Date
): RelativeTimeResult {
  const now = nowOverride || new Date();
  const currentTime = format(now, 'HH:mm');
  const [rH, rM] = reminderTime.split(':').map(Number);
  const reminderDate = new Date(now);
  reminderDate.setHours(rH, rM, 0, 0);

  const minutesDiff = differenceInMinutes(reminderDate, now);
  const isPast = reminderTime < currentTime;
  const isNow = Math.abs(minutesDiff) <= 2;

  if (log?.status === 'taken') {
    return {
      text: language === 'tr' ? 'Alındı' : 'Taken',
      isNow: false,
      isPast: false,
      minutesDiff,
    };
  }
  if (log?.status === 'skipped') {
    return {
      text: language === 'tr' ? 'Atlandı' : 'Skipped',
      isNow: false,
      isPast: false,
      minutesDiff,
    };
  }

  if (isNow) {
    return { text: language === 'tr' ? 'Şimdi' : 'Now', isNow: true, isPast: false, minutesDiff };
  }

  if (isPast) {
    const absMinutes = Math.abs(minutesDiff);
    if (absMinutes < 60) {
      return {
        text: language === 'tr' ? `${absMinutes} dk önce` : `${absMinutes} min ago`,
        isNow: false,
        isPast: true,
        minutesDiff,
      };
    }
    const hours = Math.floor(absMinutes / 60);
    return {
      text: language === 'tr' ? `${hours} saat önce` : `${hours}h ago`,
      isNow: false,
      isPast: true,
      minutesDiff,
    };
  }

  if (minutesDiff < 60) {
    return {
      text: language === 'tr' ? `${minutesDiff} dk sonra` : `in ${minutesDiff} min`,
      isNow: false,
      isPast: false,
      minutesDiff,
    };
  }
  const hours = Math.floor(minutesDiff / 60);
  return {
    text: language === 'tr' ? `${hours} saat sonra` : `in ${hours}h`,
    isNow: false,
    isPast: false,
    minutesDiff,
  };
}

export type TimeSlotKey = TimeSlotGroupData['key'];

/** Saati zaman dilimine eşler: sabah <12, öğle <17, akşam <21, gece diğer. */
export function getTimeSlotKey(hour: number): TimeSlotKey {
  if (hour < 12) return 'morning';
  if (hour < 17) return 'noon';
  if (hour < 21) return 'evening';
  return 'night';
}

/**
 * Bugünkü hatırlatmaları 4 zaman dilimine böler. Dilim kartları gün özetidir:
 * hero karttaki (şu anki) doz da sayıma girer; aksi hâlde o dilim "İlaç yok"
 * görünür ve toplam doz sayısıyla çelişir.
 */
export function groupRemindersBySlot(
  reminders: TodayReminder[],
  language: string
): TimeSlotGroupData[] {
  const tr = language === 'tr';
  const slots: TimeSlotGroupData[] = [
    { key: 'morning', emoji: '🌅', label: tr ? 'Sabah' : 'Morning', items: [] },
    { key: 'noon', emoji: '☀️', label: tr ? 'Öğle' : 'Noon', items: [] },
    { key: 'evening', emoji: '🌆', label: tr ? 'Akşam' : 'Evening', items: [] },
    { key: 'night', emoji: '🌙', label: tr ? 'Gece' : 'Night', items: [] },
  ];
  reminders.forEach(reminder => {
    const hour = parseInt(reminder.reminderTime.time.split(':')[0], 10);
    const key = getTimeSlotKey(hour);
    slots.find(slot => slot.key === key)?.items.push(reminder);
  });
  return slots;
}
