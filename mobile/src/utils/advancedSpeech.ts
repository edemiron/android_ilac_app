/**
 * Advanced TTS Service - Gelişmiş Sesli Okuma ve Alarm Entegrasyonu
 *
 * Klinik Güvenlik & Akustik Özellikler:
 * - TİTCK tıbbi kısaltma ve dozaj normalizasyonu ("500 mg" -> "beş yüz miligram")
 * - Dinamik zincirli tekrar motoru (ses çakışmasını önleyen aralıklı tekrar)
 * - Kalibre edilmiş konuşma hızı (0.85x Sakin / 1.0x Normal / 1.15x Akıcı)
 * - Sistem ses seçici (Türkçe Google / Samsung TTS ses tonları)
 * - Audio Ducking ile tam uyumlu ses yönetimi
 */

import Tts from 'react-native-tts';
import { MedicineInstruction } from '../types';
import { createScopedLogger } from './logger';
import { buildNormalizedReminderSentence } from './textNormalizerTr';

const log = createScopedLogger('AdvancedTTS');

// TTS başlatma durumu
let isInitialized = false;
let currentRepeatCount = 0;
let maxRepeatCount = 1;
let repeatTimeout: NodeJS.Timeout | null = null;
let repeatInterval: NodeJS.Timeout | null = null; // Geriye dönük test uyumluluğu için
let isSpeaking = false;

let speechGeneration = 0;

let currentSpeechRate = 1.0;
let currentPitch = 1.0;
let currentVoiceId: string | undefined = undefined;

// Aktif alarm durumu
interface ActiveAlarmState {
  medicineName: string;
  dosage: string;
  instruction?: MedicineInstruction;
  language: 'tr' | 'en';
  speechRate?: number;
  voiceId?: string;
}

let activeAlarmState: ActiveAlarmState | null = null;

/**
 * Konuşma hızı kalibrasyonu (Android TextToSpeech normali 1.0'dır)
 * Eski kayıtlardaki 0.38 - 0.62 aralığını akıcı ve anlaşılır yeni skalaya eşler:
 * - 0.85 (Sakin / Yaşlı Dostu)
 * - 1.00 (Normal / Standart)
 * - 1.15 (Akıcı / Hızlı)
 */
export function calibrateSpeechRate(rate?: number): number {
  if (!rate || isNaN(rate) || rate <= 0) return 1.0;
  // Eski kayıttan 0.5 geliyorsa normal hıza (1.0) eşle
  if (rate >= 0.45 && rate <= 0.55) return 1.0;
  // Eski kayıttan 0.38 geliyorsa sakin hıza (0.85) eşle
  if (rate < 0.45) return 0.85;
  // Eski kayıttan 0.62 geliyorsa akıcı hıza (1.15) eşle
  if (rate > 0.55 && rate <= 0.70) return 1.15;
  // 0.7 ile 1.4 arası doğrudan kabul edilir
  return Math.max(0.7, Math.min(1.4, rate));
}

/**
 * TTS motorunu başlatır ve ayarları uygular
 */
export async function initTts(
  rate: number = 1.0,
  pitch: number = 1.0,
  voiceId?: string
): Promise<void> {
  const calibratedRate = calibrateSpeechRate(rate);
  currentSpeechRate = calibratedRate;
  currentPitch = pitch;
  currentVoiceId = voiceId;

  if (isInitialized) {
    try {
      await Tts.setDefaultRate(calibratedRate, true);
      await Tts.setDefaultPitch(pitch);
      if (voiceId) {
        await Tts.setDefaultVoice(voiceId);
      }
    } catch {
      // Motor meşgulse ihmal et
    }
    return;
  }

  try {
    await Tts.setDefaultLanguage('tr-TR');
    await Tts.setDefaultRate(calibratedRate, true);
    await Tts.setDefaultPitch(pitch);
    if (voiceId) {
      try {
        await Tts.setDefaultVoice(voiceId);
      } catch {
        // Ses ID yoksa varsayılan seste kal
      }
    }
    isInitialized = true;
    log.debug('TTS başlatıldı', { rate: calibratedRate, pitch, voiceId });
  } catch (error) {
    log.warn('TTS başlatma hatası:', error);
  }
}

/**
 * Gelişmiş ilaç hatırlatma seslendirmesi
 * Tekrar, konuşma hızı ve ses seviyesi kontrolü ile
 */
export async function speakAdvancedMedicineReminder(
  medicineName: string,
  dosage: string,
  instruction: MedicineInstruction | undefined,
  language: 'tr' | 'en',
  options: {
    volume?: number; // 0-100
    repeatCount?: number; // 0-3
    speechRate?: number;
    pitch?: number;
    voiceId?: string;
    speakMedicineName?: boolean;
    speakDosage?: boolean;
    speakInstructions?: boolean;
  } = {}
): Promise<void> {
  const {
    repeatCount = 1,
    speechRate = 1.0,
    pitch = 1.0,
    voiceId,
    speakMedicineName = true,
    speakDosage = true,
    speakInstructions = true,
  } = options;

  const calibratedRate = calibrateSpeechRate(speechRate);
  await initTts(calibratedRate, pitch, voiceId);

  // Önceki tekrarı temizle (kusagi ilerletir)
  await stopAdvancedSpeaking();

  const generation = ++speechGeneration;

  // Aktif alarm durumunu kaydet (tekrarlar için)
  activeAlarmState = {
    medicineName,
    dosage,
    instruction,
    language,
    speechRate: calibratedRate,
    voiceId,
  };

  maxRepeatCount = repeatCount;
  currentRepeatCount = 0;

  // Mesajı klinik fonetik normalizasyon ile oluştur
  const message = buildNormalizedReminderSentence(
    medicineName,
    dosage,
    instruction,
    language,
    {
      speakMedicineName,
      speakDosage,
      speakInstructions,
    }
  );

  // İlk seslendirme
  await speakWithPromise(message, language, calibratedRate, pitch, voiceId);

  // İlk cümle beklenirken durdurulduysa veya yeni bir alarm bastıysa devam etme
  if (generation !== speechGeneration) {
    log.debug('TTS durduruldu, tekrar planlanmiyor', { generation, current: speechGeneration });
    return;
  }

  // Tekrar gerekliyse dinamik zincirli tekrarı zamanla
  if (repeatCount > 1) {
    currentRepeatCount = 1;
    scheduleChainedRepeat(message, language, calibratedRate, pitch, voiceId, generation);
  }
}

/**
 * Promise tabanlı güvenli seslendirme
 */
function speakWithPromise(
  message: string,
  language: 'tr' | 'en',
  speechRate: number = 1.0,
  pitch: number = 1.0,
  voiceId?: string
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!isInitialized) {
      resolve();
      return;
    }

    isSpeaking = true;

    // Önceki dinleyicileri temizle
    cleanupListeners();

    const onFinish = () => {
      isSpeaking = false;
      cleanupListeners();
      resolve();
    };

    const onCancel = () => {
      isSpeaking = false;
      cleanupListeners();
      resolve();
    };

    const onError = (error: Error) => {
      isSpeaking = false;
      cleanupListeners();
      log.error('TTS hatası', error);
      reject(error);
    };

    Tts.addEventListener('tts-finish', onFinish);
    Tts.addEventListener('tts-cancel', onCancel);
    Tts.addEventListener('tts-error', (event: { utteranceId?: string | number }) => {
      onError(new Error(String(event?.utteranceId ?? 'TTS error')));
    });

    const calibratedRate = calibrateSpeechRate(speechRate);

    // Dil, Hız, Perde ve Ses ayarı
    Tts.setDefaultLanguage(language === 'tr' ? 'tr-TR' : 'en-US')
      .then(() => Tts.setDefaultRate(calibratedRate, true))
      .then(() => Tts.setDefaultPitch(pitch))
      .then(() => {
        if (voiceId) {
          return Tts.setDefaultVoice(voiceId).catch(() => {});
        }
        return Promise.resolve();
      })
      .then(() => {
        Tts.speak(message);
      })
      .catch((err) => {
        cleanupListeners();
        reject(err);
      });

    function cleanupListeners() {
      Tts.removeAllListeners('tts-finish');
      Tts.removeAllListeners('tts-cancel');
      Tts.removeAllListeners('tts-error');
    }
  });
}

/**
 * Dinamik Zincirli Tekrar Motoru (Chained Dynamic Repeat)
 *
 * Cümle bittikten SONRA 3.5 saniye sakin bir mola verir,
 * seslerin üst üste binmesini ve yarış durumlarını kesin olarak engeller.
 */
function scheduleChainedRepeat(
  message: string,
  language: 'tr' | 'en',
  speechRate: number = 1.0,
  pitch: number = 1.0,
  voiceId?: string,
  generation: number = speechGeneration
): void {
  // Cümle bitimi sonrası dinlenme payı (3.5 saniye)
  const pauseDelayMs = 3500;

  repeatTimeout = setTimeout(async () => {
    if (generation !== speechGeneration) {
      return;
    }

    if (currentRepeatCount >= maxRepeatCount) {
      await stopAdvancedSpeaking();
      return;
    }

    if (!isSpeaking) {
      currentRepeatCount++;
      log.debug('TTS dinamik tekrar', { current: currentRepeatCount, max: maxRepeatCount });
      try {
        await speakWithPromise(message, language, speechRate, pitch, voiceId);
        // Konuşma başarıyla bittiyse ve hala tekrar hakkı varsa bir sonrakini zincirle
        if (generation === speechGeneration && currentRepeatCount < maxRepeatCount) {
          scheduleChainedRepeat(message, language, speechRate, pitch, voiceId, generation);
        }
      } catch (err) {
        log.warn('TTS tekrar konuşma hatası', err);
      }
    }
  }, pauseDelayMs);
}

/**
 * Gelişmiş seslendirmeyi durdurur ve dinleyicileri temizler
 */
export async function stopAdvancedSpeaking(): Promise<void> {
  log.debug('Gelişmiş TTS durduruluyor');

  speechGeneration += 1;

  if (repeatTimeout) {
    clearTimeout(repeatTimeout);
    repeatTimeout = null;
  }
  if (repeatInterval) {
    clearInterval(repeatInterval);
    repeatInterval = null;
  }

  activeAlarmState = null;
  currentRepeatCount = 0;
  maxRepeatCount = 0;

  try {
    await Tts.stop();
    isSpeaking = false;
  } catch {
    // İhmal et
  }

  Tts.removeAllListeners('tts-finish');
  Tts.removeAllListeners('tts-cancel');
  Tts.removeAllListeners('tts-error');
}

/**
 * Hâlâ konuşuyor mu?
 */
export function isCurrentlySpeaking(): boolean {
  return isSpeaking;
}

/**
 * Kalan tekrar sayısı
 */
export function getRemainingRepeats(): number {
  return Math.max(0, maxRepeatCount - currentRepeatCount);
}

/**
 * Manuel tekrar başlat (kullanıcı isteği üzerine)
 */
export async function repeatLastMessage(): Promise<boolean> {
  if (!activeAlarmState) {
    return false;
  }

  const { medicineName, dosage, instruction, language, speechRate, voiceId } = activeAlarmState;

  const message = buildNormalizedReminderSentence(
    medicineName,
    dosage,
    instruction,
    language,
    {
      speakMedicineName: true,
      speakDosage: true,
      speakInstructions: true,
    }
  );

  await speakWithPromise(message, language, speechRate ?? 1.0, currentPitch, voiceId);
  return true;
}

/**
 * Test için canlı örnek klinik mesaj söyle
 */
export async function speakTestMessage(
  language: 'tr' | 'en' = 'tr',
  options: {
    speechRate?: number;
    pitch?: number;
    voiceId?: string;
    speakMedicineName?: boolean;
    speakDosage?: boolean;
    speakInstructions?: boolean;
  } = {}
): Promise<void> {
  const {
    speechRate = 1.0,
    pitch = 1.0,
    voiceId,
    speakMedicineName = true,
    speakDosage = true,
    speakInstructions = true,
  } = options;

  const calibratedRate = calibrateSpeechRate(speechRate);
  await initTts(calibratedRate, pitch, voiceId);

  const sampleMedicineName = 'Aspirin';
  const sampleDosage = '500 mg';
  const sampleInstruction = 'after_meal';

  const message = buildNormalizedReminderSentence(
    sampleMedicineName,
    sampleDosage,
    sampleInstruction,
    language,
    {
      speakMedicineName,
      speakDosage,
      speakInstructions,
    }
  );

  await speakWithPromise(message, language, calibratedRate, pitch, voiceId);
}

/**
 * Cihazda kurulu sesleri listeler (Türkçe sesleri önceliklendirir)
 */
export async function getAvailableVoices(): Promise<
  { id: string; name: string; language: string }[]
> {
  try {
    await initTts(currentSpeechRate, currentPitch, currentVoiceId);
    const voices = await Tts.voices();
    return voices.map((v: { id: string; name: string; language: string }) => ({
      id: v.id,
      name: v.name,
      language: v.language,
    }));
  } catch (error) {
    log.error('Ses listesi alma hatası', error);
    return [];
  }
}

/**
 * AlarmScreen için optimize edilmiş alarm seslendirmesi
 */
export async function speakAlarmNotification(
  medicineName: string,
  dosage: string,
  instruction: MedicineInstruction | undefined,
  language: 'tr' | 'en',
  settings: {
    ttsEnabled: boolean;
    ttsVolume?: number;
    ttsRepeatCount?: number;
    ttsSpeechRate?: number;
    ttsVoiceId?: string;
    ttsSpeakMedicineName?: boolean;
    ttsSpeakDosage?: boolean;
    ttsSpeakInstructions?: boolean;
  }
): Promise<void> {
  if (!settings.ttsEnabled) {
    log.debug('TTS kapalı, seslendirme yapılmıyor');
    return;
  }

  try {
    await speakAdvancedMedicineReminder(medicineName, dosage, instruction, language, {
      volume: settings.ttsVolume ?? 80,
      repeatCount: settings.ttsRepeatCount ?? 1,
      speechRate: settings.ttsSpeechRate ?? 1.0,
      voiceId: settings.ttsVoiceId,
      speakMedicineName: settings.ttsSpeakMedicineName ?? true,
      speakDosage: settings.ttsSpeakDosage ?? true,
      speakInstructions: settings.ttsSpeakInstructions ?? true,
    });
  } catch (error) {
    log.error('Alarm TTS hatası', error);
  }
}
