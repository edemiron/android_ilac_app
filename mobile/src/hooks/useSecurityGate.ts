import { useState, useEffect, useCallback, useRef } from 'react';
import { AppState } from 'react-native';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { isDeviceLocked } from '../utils/notifications/nativeAlarm';
import {
  authenticateWithBiometrics,
  cancelBiometricPrompt,
  getLastActiveTime,
  isPinSet,
  resolveEffectiveSecuritySettings,
  shouldLockApp,
  updateLastActiveTime,
  verifyPin,
} from '../utils/security';
import type { SecuritySettings } from '../utils/security';

interface PinError {
  title: string;
  message: string;
}

interface UseSecurityGateResult {
  securityCheckComplete: boolean;
  showPinEntry: boolean;
  pinInput: string;
  setPinInput: (value: string) => void;
  securitySettings: SecuritySettings | null;
  handlePinVerify: () => Promise<void>;
  handlePinCancel: () => void;
  /**
   * PIN ekranının kendi uyarısı. Genel uyarı penceresi (`useAlert`) kullanılmaz: o kilitliyken
   * gizlidir ve kilitlenmeden önce açık kalan bir onayı taşıyor olabilir.
   */
  pinError: PinError | null;
  dismissPinError: () => void;
  /** Kişi parmak izi penceresini kapattı ve girecek PIN'i yok: pencere yeniden istenebilir. */
  showBiometricRetry: boolean;
  retryBiometrics: () => void;
}

interface UseSecurityGateOptions {
  /**
   * Alarm abort edildiğinde deferred security'yi resume etmek için çağrılır.
   * App.tsx'teki `resumeDeferredSecurityAfterAlarmAbort` ile birebir aynı mantık.
   */
  onPinSuccess?: () => void;
  /**
   * Doğrulama şu an istenebilir mi? `false` iken kapı KAPALI kalır, yalnız PIN ekranı ve
   * biyometrik istem bekletilir (biyometrik pencere çalan alarmın üstünü kapatırdı).
   */
  canAsk?: boolean;
}

/**
 * App.tsx'ten birebir çıkartılmış güvenlik kapısı (PIN/biometric) hook'u.
 *
 * Davranış sözleşmesi (değişmedi):
 * - `isAuthenticated` true olduğunda ve security açıksa, önce biometric dene
 * - Biometric başarısızsa veya PIN modundaysa, PIN giriş modalını göster
 * - PIN doğruysa securityCheckComplete=true yap, modalı kapat, last active güncelle
 * - PIN yanlışsa input temizlenir ve hata alert gösterilir
 *
 * Sonradan eklenenler:
 * - Ayarlar `resolveEffectiveSecuritySettings` ile okunur (kayıt yok ama PIN
 *   varsa kapı KAPALI; PIN yokken PIN isteyen kayıt geçersiz).
 * - Otomatik kilit: uygulama arka plandan döndüğünde `lockTimeout` dolmuşsa
 *   kapı yeniden kapanır. Eskiden ayar ekranda vardı ama hiç uygulanmıyordu.
 * - Alarm ekranı açıkken doğrulama istenmez (`canAsk`), alarm kapanınca istenir. Pencere
 *   açıkken alarm gelirse pencere kapatılır: hangisinin önce geldiği belli değildir (alarm
 *   bildirime dokunularak açılınca pencere hep önce çıkıyordu).
 * - Telefon kilitliyken ya da uygulama arka plandayken pencere açılmaz; sistem onu hemen iptal
 *   eder ve bu, kullanıcının başarısızlığı sayılırdı.
 * - PIN'i olmayan kişiden PIN istenmez; doğrulama penceresini yeniden açabilir. Kapı KAPALI kalır.
 */

/**
 * Bundan kısa süren arka plan geçişleri kilitlemez. Sistem diyalogları
 * (izin penceresi, biyometrik istem) Android'de kısa bir background→active
 * geçişi üretir; bunların her biri kilit tetiklerse kullanıcı döngüye girer.
 */
export const AUTO_LOCK_MIN_BACKGROUND_MS = 3000;

/** Sistem pencereyi geç çizerse ilk kapatma boşa gider; pencere kapanana kadar yinelenir. */
const PROMPT_CLOSE_RETRY_MS = 250;
/** Telefon açıldığı olay olarak gelmez; uygulama öndeyken bu aralıkla sorulur. */
const PHONE_LOCK_RETRY_MS = 500;

const usesBiometrics = (settings: SecuritySettings) =>
  settings.securityType === 'biometric' || settings.securityType === 'both';

export function useSecurityGate(options: UseSecurityGateOptions = {}): UseSecurityGateResult {
  const { canAsk = true } = options;
  const { isAuthenticated } = useAuth();
  const { language } = useLanguage();

  const [securityCheckComplete, setSecurityCheckComplete] = useState(false);
  const [showPinEntry, setShowPinEntry] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<PinError | null>(null);
  const [securitySettings, setSecuritySettings] = useState<SecuritySettings | null>(null);
  const [showBiometricRetry, setShowBiometricRetry] = useState(false);
  const [isAskPending, setIsAskPending] = useState(false);
  const [isPromptOpen, setIsPromptOpen] = useState(false);
  const [isAppActive, setIsAppActive] = useState(AppState.currentState !== 'background');

  // Biyometrik istem açıkken gelen AppState geçişleri kilit SAYILMAZ.
  const authInProgressRef = useRef(false);
  const backgroundedAtRef = useRef<number | null>(null);
  // Pencere açıkken alarm açıldı mı? Alarm, iptalin yanıtı gelmeden kapanmış olabilir.
  const wasInterruptedByAlarmRef = useRef(false);
  if (!canAsk) wasInterruptedByAlarmRef.current = true;
  const securityCheckCompleteRef = useRef(securityCheckComplete);
  securityCheckCompleteRef.current = securityCheckComplete;

  const checkSecurity = useCallback(async () => {
    const secSettings = await resolveEffectiveSecuritySettings();
    if (!secSettings || !secSettings.securityEnabled || secSettings.securityType === 'none') {
      setSecurityCheckComplete(true);
      return;
    }

    setSecuritySettings(secSettings);
    setIsAskPending(true);
  }, []);

  const askForUnlock = useCallback(async (secSettings: SecuritySettings) => {
    // Biyometrik kontrol
    if (usesBiometrics(secSettings)) {
      authInProgressRef.current = true;
      wasInterruptedByAlarmRef.current = false;
      setIsPromptOpen(true);
      let bioResult: Awaited<ReturnType<typeof authenticateWithBiometrics>>;
      try {
        bioResult = await authenticateWithBiometrics();
      } finally {
        authInProgressRef.current = false;
        setIsPromptOpen(false);
      }
      if (bioResult.success) {
        await updateLastActiveTime();
        setSecurityCheckComplete(true);
        return;
      }
      // Pencereyi kullanıcı değil alarm ya da telefonun kilidi kapattı: uygun olunca yeniden sor.
      if (wasInterruptedByAlarmRef.current || (await isDeviceLocked())) {
        setIsAskPending(true);
        return;
      }
      // "biometric" modunda PIN'in olması gerekmez; olmayan PIN sorulursa kişi içeri giremez.
      if (secSettings.securityType === 'biometric' && !(await isPinSet())) {
        setShowBiometricRetry(true);
        return;
      }
    }

    setShowPinEntry(true);
  }, []);

  useEffect(() => {
    if (!isAskPending || !canAsk || !isAppActive || !securitySettings) return undefined;

    let isStale = false;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    const ask = async () => {
      const isPhoneLocked = usesBiometrics(securitySettings) && (await isDeviceLocked());
      if (isStale) return;
      if (isPhoneLocked) {
        retryTimer = setTimeout(() => void ask(), PHONE_LOCK_RETRY_MS);
        return;
      }
      setIsAskPending(false);
      void askForUnlock(securitySettings);
    };
    void ask();

    return () => {
      isStale = true;
      clearTimeout(retryTimer);
    };
  }, [isAskPending, canAsk, isAppActive, securitySettings, askForUnlock]);

  // Alarm açıldı ama doğrulama penceresi üstünde: kapat.
  useEffect(() => {
    if (canAsk || !isPromptOpen) return undefined;

    void cancelBiometricPrompt();
    const timer = setInterval(() => void cancelBiometricPrompt(), PROMPT_CLOSE_RETRY_MS);
    return () => clearInterval(timer);
  }, [canAsk, isPromptOpen]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextState => {
      if (nextState === 'background') setIsAppActive(false);
      if (nextState === 'active') setIsAppActive(true);
    });
    // İlk render ile bu etki arasında uygulama öne gelmiş olabilir.
    setIsAppActive(AppState.currentState !== 'background');
    return () => subscription.remove();
  }, []);

  // Güvenlik kontrolü - app açılışında
  useEffect(() => {
    if (!isAuthenticated) return;
    void checkSecurity();
  }, [isAuthenticated, checkSecurity]);

  // Otomatik kilit — arka plandan dönüşte `lockTimeout` dolduysa kapıyı kapat.
  useEffect(() => {
    if (!isAuthenticated) return undefined;

    const subscription = AppState.addEventListener('change', nextState => {
      if (nextState === 'background') {
        if (authInProgressRef.current) return;
        backgroundedAtRef.current = Date.now();
        // Yalnızca kilit AÇIKKEN damgala: kilitli ekranda arka plana gitmek
        // "son aktif" zamanını tazeleyip kilidi atlatmamalı.
        if (securityCheckCompleteRef.current) void updateLastActiveTime();
        return;
      }
      if (nextState !== 'active') return;

      const backgroundedAt = backgroundedAtRef.current;
      backgroundedAtRef.current = null;
      if (backgroundedAt === null || authInProgressRef.current) return;
      if (!securityCheckCompleteRef.current) return; // zaten kilitli / kontrol sürüyor
      if (Date.now() - backgroundedAt < AUTO_LOCK_MIN_BACKGROUND_MS) return;

      void (async () => {
        const secSettings = await resolveEffectiveSecuritySettings();
        if (!secSettings || !secSettings.securityEnabled || secSettings.securityType === 'none') {
          return;
        }
        const lastActiveTime = await getLastActiveTime();
        const shouldLock = await shouldLockApp(
          secSettings.lockTimeout,
          lastActiveTime ?? undefined
        );
        if (!shouldLock) return;

        setSecurityCheckComplete(false);
        await checkSecurity();
      })();
    });

    return () => subscription.remove();
  }, [isAuthenticated, checkSecurity]);

  const handlePinVerify = useCallback(async () => {
    if (!pinInput || pinInput.length < 4) {
      setPinError({
        title: language === 'tr' ? 'Geçersiz PIN' : 'Invalid PIN',
        message:
          language === 'tr' ? 'PIN en az 4 haneli olmalı.' : 'PIN must be at least 4 digits.',
      });
      return;
    }

    const result = await verifyPin(pinInput);
    if (result.success) {
      setPinInput('');
      setShowPinEntry(false);
      await updateLastActiveTime();
      setSecurityCheckComplete(true);
      options.onPinSuccess?.();
    } else {
      setPinError({
        title: language === 'tr' ? 'Yanlış PIN' : 'Incorrect PIN',
        message:
          result.error ||
          (language === 'tr' ? 'Girdiğiniz PIN doğru değil.' : 'The PIN you entered is incorrect.'),
      });
      if (!result.success) {
        setPinInput('');
      }
    }
  }, [pinInput, language, options]);

  const handlePinCancel = useCallback(() => {
    setPinInput('');
    setShowPinEntry(false);
  }, []);

  const dismissPinError = useCallback(() => setPinError(null), []);

  const retryBiometrics = useCallback(() => {
    setShowBiometricRetry(false);
    setIsAskPending(true);
  }, []);

  return {
    securityCheckComplete,
    showPinEntry,
    pinInput,
    setPinInput,
    securitySettings,
    handlePinVerify,
    handlePinCancel,
    pinError,
    dismissPinError,
    showBiometricRetry,
    retryBiometrics,
  };
}
