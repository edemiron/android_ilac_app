import { useEffect } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { refreshWidget } from '../../../services/widgetService';
import { useMedicineStore } from '../../../stores/medicineStore';
import { createScopedLogger } from '../../../utils/logger';
import {
  checkAndShowPersistentNotifications,
  dismissAllPersistentNotifications,
} from '../../../utils/persistentNotification';

const log = createScopedLogger('HomeForegroundSync');

/**
 * Kaçan dozları, widget'ı ve kalıcı bildirimi uygulamayla eşit tutar.
 *
 * Bağımlılıklar bilerek geniştir: uygulama içinde widget'ı yenileyen TEK yer burasıdır, bu yüzden
 * her ilaç ve kayıt değişikliğinde de çalışmalıdır; yoksa widget alınmış dozu bekliyor gösterir.
 */
export function useForegroundSync(): void {
  const medicines = useMedicineStore(state => state.medicines);
  const reminderTimes = useMedicineStore(state => state.reminderTimes);
  const medicineLogs = useMedicineStore(state => state.medicineLogs);
  const markMissedReminders = useMedicineStore(state => state.markMissedReminders);
  const persistentEnabled = useMedicineStore(state => state.settings.persistentNotificationEnabled);

  useEffect(() => {
    const sync = () => {
      try {
        markMissedReminders();
        refreshWidget();
        dismissAllPersistentNotifications();
      } catch (error) {
        log.warn('Ön plan senkronizasyon hatası', error);
      }
    };
    sync();

    const subscription = AppState.addEventListener('change', (next: AppStateStatus) => {
      if (next === 'active') {
        sync();
      } else if (next === 'background' && persistentEnabled) {
        checkAndShowPersistentNotifications(medicines, reminderTimes, medicineLogs).catch(error => {
          log.warn('Kalıcı bildirim kontrolü hatası', error);
        });
      }
    });
    return () => subscription.remove();
  }, [markMissedReminders, medicines, reminderTimes, medicineLogs, persistentEnabled]);
}
