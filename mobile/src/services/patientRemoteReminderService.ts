/**
 * patientRemoteReminderService — Hasta İçin Uzaktan Hatırlatma Bildirimi ve Olay Dağıtıcısı
 *
 * Bakıcıdan gelen uzaktan ilaç hatırlatması (nudge) için:
 * 1. Notifee ile sistem bildirimi gösterir.
 * 2. Uygulama içi tam ekran modal abonelerine anlık sinyal gönderir.
 */

import notifee, { AndroidImportance } from '@notifee/react-native';
import type { RemoteReminderData } from './caregiverService';
import { createScopedLogger } from '../utils/logger';
import { PATIENT_REMOTE_REMINDER_CHANNEL_ID } from '../utils/notifications/channels';

const log = createScopedLogger('PatientRemoteReminderService');

type PatientReminderListener = (reminder: RemoteReminderData | null) => void;
const reminderListeners = new Set<PatientReminderListener>();
let currentActiveReminder: RemoteReminderData | null = null;

/** "Doz hatırlatmalarında ilaç adını gizle" ayarı (lazy require: dairesel bağımlılık). */
function isMedicineNameHidden(): boolean {
  try {
    const storeModule = require('../stores/medicineStore') as {
      useMedicineStore: {
        getState: () => { settings?: { hideMedicineNameInReminders?: boolean } };
      };
    };
    return storeModule.useMedicineStore.getState().settings?.hideMedicineNameInReminders === true;
  } catch (_error) {
    return false;
  }
}

/**
 * Gelen uzaktan hatırlatmayı tetikle (Sistem bildirimi + Tam ekran modal)
 */
export async function triggerPatientRemoteReminder(data: RemoteReminderData): Promise<void> {
  log.info('triggerPatientRemoteReminder tetiklendi', data);
  currentActiveReminder = data;

  // 1. Sistem Heads-Up Bildirimi
  try {
    const title = `🔔 ${data.caregiverName} İlaç Hatırlatması Gönderdi!`;
    // Gizlilik ayari acikken ilac adi bildirime yazilmaz (bkz. content.ts).
    // Bakicinin kendi yazdigi mesaja dokunulmaz.
    const message = data.customMessage
      ? `"${data.customMessage}"`
      : isMedicineNameHidden()
        ? `${data.scheduledTime} dozunuzu almayı unutmayın.`
        : `${data.medicineName} (${data.scheduledTime}) ilacınızı almayı unutmayın.`;

    await notifee.displayNotification({
      title,
      body: message,
      android: {
        channelId: PATIENT_REMOTE_REMINDER_CHANNEL_ID,
        importance: AndroidImportance.HIGH,
        pressAction: {
          id: 'default',
        },
        color: '#0D9488',
        smallIcon: 'ic_launcher',
      },
    });
  } catch (err) {
    log.warn('Sistem bildirimi gösterilemedi', err);
  }

  // 2. Uygulama içi dinleyicileri uyar
  reminderListeners.forEach(listener => {
    try {
      listener(data);
    } catch (listenerErr) {
      log.error('Reminder listener callback error', listenerErr);
    }
  });
}

/**
 * UI Bileşenlerinin canlı hatırlatıcıya abone olması
 */
export function subscribeToActivePatientReminder(listener: PatientReminderListener): () => void {
  reminderListeners.add(listener);
  if (currentActiveReminder) {
    listener(currentActiveReminder);
  }
  return () => {
    reminderListeners.delete(listener);
  };
}

/**
 * Aktif hatırlatıcıyı temizle (Kapat / İşlem yapıldı)
 */
export function clearCurrentActivePatientReminder(): void {
  currentActiveReminder = null;
  reminderListeners.forEach(listener => {
    try {
      listener(null);
    } catch (err) {
      log.error('Error clearing active reminder', err);
    }
  });
}
