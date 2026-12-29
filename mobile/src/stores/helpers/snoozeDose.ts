/**
 * Dozu erteleme — TEK YOL.
 *
 * Bugün ekranı, alarm ekranı ve bildirimdeki "Ertele" (uygulama açıkken `App.tsx`, kapalıyken
 * `index.ts`) buradan geçer. Ayrı ayrı yazılıyken planlayıcıya ayar geçirmeyi unutuyordu; planlayıcı
 * sessizce varsayılana düştüğü için gizlenen ilaç adı bildirime yazılıyor, Gece Modu yok sayılıyordu.
 *
 * Kayıt bildirimle AYNI `snoozeId`yi taşır: yeniden planlama bildirim kimliğini kayıttan üretir,
 * farklı olsaydı eskisinin yanına ikinci bir erteleme kurulurdu.
 */
import { cancelNotification, scheduleSnoozeNotification } from '../../utils/notifications';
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

/**
 * Birlikte ertelenen dozlar: ya hepsi ertelenir ya hiçbiri.
 *
 * Kayıt ve hak düşümü bildirimlerden SONRA yazılır: kurulamayan erteleme hak harcamaz. Biri
 * kurulamazsa o ana dek kurulanlar iptal edilir ve `false` döner.
 */
export async function snoozeDoses(
  store: SnoozeStore,
  doses: DoseToSnooze[],
  minutes?: number
): Promise<boolean> {
  const { settings } = store;
  const armed: {
    dose: DoseToSnooze;
    snoozeId: string;
    notificationId: string;
    triggerTime: Date;
  }[] = [];

  for (const dose of doses) {
    const snoozeId = generateId();
    const scheduled = await scheduleSnoozeNotification({
      ...dose,
      snoozeId,
      snoozeDuration: minutes ?? (settings.snoozeDuration || 5),
      settings,
    });
    if (!scheduled) {
      await Promise.all(
        armed.map(({ notificationId, dose: { medicine, reminderTime } }) =>
          cancelNotification(notificationId, {
            medicineId: medicine.id,
            reminderTimeId: reminderTime.id,
          })
        )
      );
      return false;
    }
    armed.push({ dose, snoozeId, ...scheduled });
  }

  armed.forEach(({ dose, snoozeId, notificationId, triggerTime }) =>
    store.createSnooze(
      dose.medicine.id,
      dose.reminderTime.id,
      dose.originalScheduledTime,
      triggerTime,
      notificationId,
      snoozeId
    )
  );
  return true;
}

/** Çalan tek dozu kullanıcının erteleme süresi kadar erteler. */
export const snoozeDose = (store: SnoozeStore, dose: DoseToSnooze) => snoozeDoses(store, [dose]);
