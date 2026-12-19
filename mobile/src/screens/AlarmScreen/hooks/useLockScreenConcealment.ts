/**
 * Alarm ekrani kilit ekraninin USTUNDE acilir. "Doz hatirlatmalarinda ilac
 * adini gizle" ayari acikken ad, telefonun kilidi acilana kadar gosterilmez
 * (gerekce: utils/notifications/content.ts).
 *
 * - Ayar kapaliysa hic sorgu yapilmaz, `false` doner.
 * - Ayar acikken ilk kare GIZLI baslar (native cevap gelene kadar ad bir an
 *   bile gorunmesin), kilit acildigi gorulunce ad gosterilir ve sorgu durur.
 * - Kilit acilmasi bir olay olarak gelmedigi icin kisa aralikla sorulur;
 *   uygulama one geldiginde hemen bir kez daha sorulur.
 */

import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useMedicineStore } from '../../../stores/medicineStore';
import { isDeviceLocked } from '../../../utils/notifications/nativeAlarm';

const POLL_INTERVAL_MS = 1500;

export function useLockScreenConcealment(): boolean {
  const hideName = useMedicineStore(state => state.settings?.hideMedicineNameInReminders === true);
  const [concealed, setConcealed] = useState(hideName);

  useEffect(() => {
    if (!hideName) {
      setConcealed(false);
      return undefined;
    }

    let active = true;
    let timer: ReturnType<typeof setInterval> | null = null;
    const stop = () => {
      if (timer) clearInterval(timer);
      timer = null;
    };
    const check = async () => {
      const locked = await isDeviceLocked();
      if (!active) return;
      setConcealed(locked);
      if (!locked) stop();
    };

    setConcealed(true);
    void check();
    timer = setInterval(() => void check(), POLL_INTERVAL_MS);
    const subscription = AppState.addEventListener('change', () => void check());

    return () => {
      active = false;
      stop();
      subscription.remove();
    };
  }, [hideName]);

  return concealed;
}
