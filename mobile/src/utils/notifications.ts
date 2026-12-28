// Sprint 3 — notifications.ts barrel re-exports.
// Uygulamanin kullandigi fonksiyon ve tipleri ./notifications/* modullerinden
// tek yerden disa aktarir.

// Diagnostics — interfaces isolatedModules icin `export type` ile
export { analyzeNotificationDrift } from './notifications/diagnostics';
export type { NotificationDriftReport } from './notifications/diagnostics';

// Permissions
export {
  openPowerManagerSettings,
  checkAllPermissions,
  openFullScreenIntentSettings,
  requestNotificationPermissions,
  requestExactAlarmPermission,
  requestBatteryOptimizationPermission,
  openNotificationSettings,
} from './notifications/permissions';

// Schedule
export {
  scheduleMedicineNotification,
  scheduleSnoozeNotification,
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

// Vibration
export { stopAlarmVibration } from './notifications/vibration';

// Listeners
export { setupNotificationListeners } from './notifications/listeners';

// Channels
export { createNotificationChannels } from './notifications/channels';
