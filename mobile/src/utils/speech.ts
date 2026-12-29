import Tts from 'react-native-tts';
import { createScopedLogger } from './logger';

const log = createScopedLogger('Speech');

// TTS başlatma
let isInitialized = false;

async function initTts(rate: number = 1.0): Promise<void> {
  if (isInitialized) return;

  try {
    await Tts.setDefaultLanguage('tr-TR');
    await Tts.setDefaultRate(rate, true);
    await Tts.setDefaultPitch(1.0);
    isInitialized = true;
  } catch (error) {
    log.warn('TTS initialization failed', error);
  }
}

// Genel mesaj söyle
export async function speak(message: string, language: 'tr' | 'en' = 'tr'): Promise<void> {
  await initTts();

  try {
    await Tts.stop();
  } catch {
    // Ignore if not speaking
  }

  await Tts.setDefaultLanguage(language === 'tr' ? 'tr-TR' : 'en-US');

  return new Promise((resolve, reject) => {
    const onFinish = () => {
      Tts.removeAllListeners('tts-finish');
      Tts.removeAllListeners('tts-cancel');
      resolve();
    };

    const onCancel = () => {
      Tts.removeAllListeners('tts-finish');
      Tts.removeAllListeners('tts-cancel');
      resolve();
    };

    Tts.addEventListener('tts-finish', onFinish);
    Tts.addEventListener('tts-cancel', onCancel);

    try {
      Tts.speak(message);
    } catch (error) {
      reject(error);
    }
  });
}

export async function stopSpeaking(): Promise<void> {
  try {
    await Tts.stop();
  } catch {
    // Safe to ignore if not speaking
  }
}
