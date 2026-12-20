/**
 * useUserTimeZoneSync — Cihazın saat dilimini `users/{uid}.timeZone`a senkronlar.
 *
 * Oturum açıldığında (uid belli olunca) ve uygulama her ön plana geldiğinde kontrol eder;
 * gezi/saat dilimi ayarı değişmişse yeni değeri yazar. Yalnız değişince yazılır, hata
 * sessizdir (bkz. `services/userTimeZoneSync.ts`).
 */

import { useEffect } from 'react';
import { AppState } from 'react-native';
import { syncUserTimeZone } from '../services/userTimeZoneSync';

export function useUserTimeZoneSync(uid: string | null | undefined): void {
  useEffect(() => {
    if (!uid) return;

    void syncUserTimeZone(uid);

    const subscription = AppState.addEventListener('change', nextState => {
      if (nextState === 'active') void syncUserTimeZone(uid);
    });
    return () => subscription.remove();
  }, [uid]);
}
