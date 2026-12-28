/**
 * Notifications — wake module.
 *
 * MIUI / cihaz wake kontrolü. Sprint 3 (notifications.ts modular).
 * Native AlarmModule native bridge uzerinden wakeAndOpenApp.
 */

import { Platform, NativeModules } from 'react-native';
import { createScopedLogger } from '../logger';

const log = createScopedLogger('NotificationWake');

/**
 * Cihaz ekranini ac + uygulamayi one getir (MIUI AlarmModule native bridge).
 */
export async function wakeAndOpenApp(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;

  try {
    const { AlarmModule } = NativeModules;
    if (AlarmModule) {
      // Kotlin tarafı bir parametre bekler (doz bilgisi). Doz yoksa yalnız ekranı uyandırır.
      await AlarmModule.wakeAndOpenApp(null);
      log.debug('AlarmModule: Screen woken + app opened');
      return true;
    }
  } catch (error) {
    log.error('AlarmModule: wakeAndOpenApp failed', error);
  }
  return false;
}

/**
 * SOS penceresinin açılıp kapandığını native tarafa bildirir; kapanınca uygulama kilit ekranının
 * üstünde görünür kalmaz. O sırada çalan bir doz alarmı varsa native taraf ona dokunmaz.
 */
export async function setSosModalVisible(visible: boolean): Promise<void> {
  if (Platform.OS !== 'android') return;

  try {
    await NativeModules.AlarmModule?.setSosModalVisible?.(visible);
  } catch (error) {
    log.error('AlarmModule: setSosModalVisible failed', error);
  }
}
