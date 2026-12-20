import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/**
 * useReduceMotion — Sistem "hareketi azalt" tercihini dinler (varsayılan false).
 * Abonelik her zaman cleanup'ta remove() edilir.
 *
 * Yalnızca dekoratif animasyonlar için kullanın; alarm sesi/titreşim/TTS etkilenmez.
 * Alarm ekranında da çağrıldığı için okuma/abonelik hatası ekranı asla düşürmez.
 */
export function useReduceMotion(): boolean {
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let mounted = true;
    let subscription: { remove: () => void } | undefined;

    try {
      AccessibilityInfo.isReduceMotionEnabled?.()
        ?.then((v: boolean) => {
          if (mounted) setReduceMotion(v);
        })
        .catch(() => {
          /* sessizce düş, varsayılan false */
        });
      subscription = AccessibilityInfo.addEventListener?.('reduceMotionChanged', (v: boolean) => {
        if (mounted) setReduceMotion(v);
      });
    } catch {
      /* AccessibilityInfo kullanılamıyorsa varsayılan false */
    }

    return () => {
      mounted = false;
      subscription?.remove();
    };
  }, []);

  return reduceMotion;
}
