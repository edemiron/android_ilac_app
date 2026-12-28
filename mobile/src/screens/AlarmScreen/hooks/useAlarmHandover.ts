/**
 * AlarmScreen, çalan alarmı native taraftan ne zaman devralabilir?
 *
 * JS alarmı bildirimlerden önce öğrenir ve bu ekran kilidin arkasında, görünmeden kurulabilir.
 * Kilidi aşan tek yol tam ekran bildirimleridir (taşıyıcı ve ses servisi). Ekran görünmeden
 * kapatılırlarsa alarm kilidin arkasında kalır; ekran görünene kadar iş native taraftadır.
 */
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { isNativeAlarmRunning } from '../../../utils/notifications/nativeAlarm';

const NATIVE_CHECK_INTERVAL_MS = 3_000;

// Yalnız kesin `background` bekletir; durum bilinmiyorsa ekran eskisi gibi hemen devralır.
const isAppVisible = () => AppState.currentState !== 'background';

export interface AlarmHandover {
  /** Ekran görünür oldu: tam ekran bildirimleri artık kapatılabilir. */
  isVisible: boolean;
  /** Sesi bu ekran çalabilir: ekran görünür ya da native servis çalmıyor. */
  canPlaySound: boolean;
}

export function useAlarmHandover(): AlarmHandover {
  const [isVisible, setIsVisible] = useState(isAppVisible);
  const [isNativeSilent, setIsNativeSilent] = useState(false);

  useEffect(() => {
    if (isVisible) return undefined;

    const update = () => {
      if (isAppVisible()) setIsVisible(true);
    };
    const subscription = AppState.addEventListener('change', update);
    // İlk render ile bu etki arasında ekran açılmış olabilir.
    update();

    const timer = setInterval(() => {
      void isNativeAlarmRunning().then(running => {
        if (!running) setIsNativeSilent(true);
      });
    }, NATIVE_CHECK_INTERVAL_MS);

    return () => {
      subscription.remove();
      clearInterval(timer);
    };
  }, [isVisible]);

  return { isVisible, canPlaySound: isVisible || isNativeSilent };
}
