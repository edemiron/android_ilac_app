import { useCallback, useEffect, useState } from 'react';
import { createScopedLogger } from '../../../utils/logger';
import { speak, stopSpeaking } from '../../../utils/speech';

const log = createScopedLogger('SpokenDoses');

/** Dozu sesli okur; ikinci dokunuş ya da ekrandan ayrılmak okumayı durdurur. */
export function useSpokenDoses(language: 'tr' | 'en', isFocused: boolean) {
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    if (!isFocused || !speaking) return;
    return () => {
      stopSpeaking();
    };
  }, [isFocused, speaking]);

  const toggle = useCallback(
    async (message: string) => {
      if (speaking) {
        setSpeaking(false);
        return;
      }
      setSpeaking(true);
      try {
        await speak(message, language);
      } catch (error) {
        log.warn('Doz sesli okunamadı', error);
      } finally {
        setSpeaking(false);
      }
    },
    [language, speaking]
  );

  return { speaking, toggle };
}
