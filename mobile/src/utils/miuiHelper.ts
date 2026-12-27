/**
 * MIUI (Xiaomi) Battery Optimization Helper
 * UCES Native: Guides users to whitelist the app for reliable alarms
 */

import { Platform, NativeModules } from 'react-native';

/**
 * Check if device is MIUI (Xiaomi/Redmi/Poco)
 */
export function isMIUIDevice(): boolean {
  if (Platform.OS !== 'android') return false;

  // NativeModules.PlatformConstants test ortaminda veya nadir cihazlarda
  // undefined olabilir; bu durumda MIUI degil varsayalim (safe default).
  const platformConstants = NativeModules?.PlatformConstants;
  if (!platformConstants) return false;

  const manufacturer = String(platformConstants.Manufacturer ?? '').toLowerCase();
  const brand = String(platformConstants.Brand ?? '').toLowerCase();

  return (
    manufacturer.includes('xiaomi') ||
    manufacturer.includes('redmi') ||
    manufacturer.includes('poco') ||
    manufacturer.includes('mi') ||
    brand.includes('xiaomi') ||
    brand.includes('redmi') ||
    brand.includes('poco')
  );
}
