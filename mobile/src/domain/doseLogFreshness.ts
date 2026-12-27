/**
 * Bakıcıya "az önce aldı/atladı" diye bildirilecek kadar yeni mi?
 *
 * Bulut eşitlemesi izni sonradan verilince telefonda biriken 30 günlük kayıt buluta topluca
 * yazılır. Her biri bulutta "yeni belge" olduğu için bakıcının telefonu eski dozlar için
 * onlarca kez çalardı. Sunucudaki karşılığı: `server/functions/notify.js` → isStaleDoseLog.
 */
import { toIsoString } from './timestamps';

export const DOSE_ALERT_MAX_AGE_MS = 24 * 60 * 60 * 1000;

interface DoseLogTimes {
  takenAt?: unknown;
  createdAt?: unknown;
  scheduledTime?: unknown;
}

/** Zamanı okunamayan kayıt ESKİ SAYILMAZ: gerçek bir doz uyarısını susturmak daha kötüdür. */
export function isStaleDoseLog(log: DoseLogTimes, nowMs: number = Date.now()): boolean {
  const recordedAt = Date.parse(
    toIsoString(log.takenAt ?? log.createdAt ?? log.scheduledTime) ?? ''
  );
  return nowMs - recordedAt > DOSE_ALERT_MAX_AGE_MS;
}
