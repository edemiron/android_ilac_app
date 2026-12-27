/**
 * Geri çevrilen doz alarmı (doz zaten kayıtlı, ilaç silinmiş, erteleme iptal edilmiş…).
 *
 * Native taraf alarmı JS'e sormadan çalar: ses servisi başlar, bildirimler atılır, kilitli
 * telefonda pencere kilidin üstünde açılır. Bunları normalde AlarmScreen kapatır; geri çevrilen
 * alarmda o ekran açılmayınca uygulama kilitli telefonda görünür kalırdı.
 */
import { getNotificationIdForAlarmData, type AlarmNavigationData } from '../alarmNavigation';
import { dismissNotification } from './actions';
import { endRejectedNativeAlarm } from './nativeAlarm';

export async function endRejectedAlarm(
  data: AlarmNavigationData,
  { stopRinging }: { stopRinging: boolean }
): Promise<void> {
  if (stopRinging) {
    const notificationId = getNotificationIdForAlarmData(data);
    if (notificationId) await dismissNotification(notificationId);
  }
  await endRejectedNativeAlarm(data, stopRinging);
}
