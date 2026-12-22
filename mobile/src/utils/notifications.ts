// Sprint 3 — notifications.ts barrel re-exports.
// Tum fonksiyon/sabit/tip degerleri ilgili ./notifications/* modullerinden
// yeniden export edilir; geriye donuk import uyumlulugu korunur.

export { getAlarmNotificationId } from './notifications/ids';

// Diagnostics — interfaces isolatedModules icin `export type` ile
export { analyzeNotificationDrift, getNotificationDiagnostics } from './notifications/diagnostics';
export type {
  NotificationDriftReport,
  NotificationDiagnosticsSnapshot,
} from './notifications/diagnostics';

// Permissions — runtime ve ayri type'lar
export {
  openPowerManagerSettings,
  checkAllPermissions,
  openFullScreenIntentSettings,
  requestNotificationPermissions,
  requestExactAlarmPermission,
  requestBatteryOptimizationPermission,
  openNotificationSettings,
} from './notifications/permissions';

// Schedule — runtime + ScheduleSnoozeParams type
export {
  scheduleMedicineNotification,
  scheduleSnoozeNotification,
  scheduleTestAlarmNotification,
  scheduleExpiryReminder,
  cancelExpiryReminder,
} from './notifications/schedule';

// Cancel — sadece orphan/cancel ailesi
export {
  cancelNotification,
  cancelMedicineNotifications,
  cleanupOrphanNotifications,
} from './notifications/cancel';

// Actions — genel cancel/dismiss/sendTest ailesi
export {
  cancelAllNotifications,
  dismissNotification,
  sendTestNotification,
} from './notifications/actions';

// Time + vibration + behavior
export { isInQuietHours } from './notifications/time';
export { stopAlarmVibration } from './notifications/vibration';

// Listeners
export { setupNotificationListeners } from './notifications/listeners';

// Channels
export { createNotificationChannels } from './notifications/channels';

// Expo-notifications ile uyumluluk icin eski fonksiyon adi

// MIUI Helper re-exports
