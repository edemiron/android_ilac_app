/**
 * Screen Security Module (KVKK & Anti-Screen Capture Shield)
 *
 * Provides protection against unauthorized screenshots and ensures health data
 * is redacted in the Android Recents / App Switcher overview.
 * Uses Android WindowManager.LayoutParams.FLAG_SECURE via native AlarmModule.
 */

import { useEffect } from 'react';
import { Platform, NativeModules } from 'react-native';
import { createScopedLogger } from '../logger';

const log = createScopedLogger('ScreenSecurity');

/**
 * Android WindowManager.LayoutParams.FLAG_SECURE bayrağını açar veya kapatır.
 *
 * @param enabled true: Ekran görüntüsü alma ve Recents önizlemesi engellenir.
 *                false: Ekran koruması serbest bırakılır.
 */
export async function setScreenSecurity(enabled: boolean): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return true; // iOS için non-applicable / no-op
  }

  try {
    const alarmModule = NativeModules?.AlarmModule;
    if (alarmModule && typeof alarmModule.setScreenSecure === 'function') {
      const result = await alarmModule.setScreenSecure(enabled);
      log.debug('setScreenSecurity uygulandı', { enabled, result });
      return !!result;
    }
  } catch (error) {
    log.error('setScreenSecurity hatası', error);
  }

  return false;
}

/**
 * React Hook: Bileşen açıkken otomatik olarak FLAG_SECURE'ı aktif eder,
 * bileşenden çıkıldığında veya kapandığında korumayı güvenle kaldırır.
 *
 * @param enabled Korumayı açıp kapatmak için kontrol bayrağı (varsayılan: true)
 */
export function useScreenSecurity(enabled: boolean = true): void {
  useEffect(() => {
    if (enabled) {
      setScreenSecurity(true);
      return () => {
        setScreenSecurity(false);
      };
    }
    return undefined;
  }, [enabled]);
}
