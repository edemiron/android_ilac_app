/**
 * Dozu erteleme — TEK YOL.
 *
 * Alarm ekranı ve bildirimdeki "Ertele" (uygulama açıkken `App.tsx`, kapalıyken `index.ts`)
 * buradan geçer. Üçü ayrı ayrı yazılıyken planlayıcıya ayar geçirmeyi unutuyordu; planlayıcı
 * sessizce varsayılana düştüğü için gizlenen ilaç adı bildirime yazılıyor, Gece Modu yok sayılıyordu.
 *
 * Kayıt bildirimle AYNI `snoozeId`yi taşır: yeniden planlama bildirim kimliğini kayıttan üretir,
 * farklı olsaydı eskisinin yanına ikinci bir erteleme kurulurdu.
 */
import { scheduleSnoozeNotification } from '../../utils/notifications';
import { generateId } from '../../utils/idGenerator';
import type { Medicine, ReminderTime, UserSettings } from '../../types';

interface SnoozeStore {
  settings: UserSettings;
  createSnooze: (
    medicineId: string,
    reminderTimeId: string,
    originalScheduledTime: string,
    triggerTime: Date,
    notificationId: string,
    snoozeId: string
  ) => unknown;
}

interface DoseToSnooze {
  medicine: Medicine;
  reminderTime: ReminderTime;
  /** Dozun kendi zamanı; ertelemenin çaldığı an değil. */
  originalScheduledTime: string;
  /** Bu erteleme dozun kaçıncı ertelemesi (1, 2, 3...). */
  snoozeCount: number;
}

/** Bildirim kurulamazsa kayıt da yazılmaz: hak düşmez. */
export async function snoozeDose(store: SnoozeStore, dose: DoseToSnooze): Promise<void> {
  const { settings } = store;
  const snoozeId = generateId();
  const scheduled = await scheduleSnoozeNotification({
    ...dose,
    snoozeId,
    snoozeDuration: settings.snoozeDuration || 5,
    settings,
  });
  if (!scheduled) return;

  store.createSnooze(
    dose.medicine.id,
    dose.reminderTime.id,
    dose.originalScheduledTime,
    scheduled.triggerTime,
    scheduled.notificationId,
    snoozeId
  );
}
