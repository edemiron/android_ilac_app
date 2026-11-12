import { useState, useEffect, useCallback } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { useAlert } from '../contexts/AlertContext';
import {
  authenticateWithBiometrics,
  getSecuritySettings,
  updateLastActiveTime,
  getLastActiveTime,
  shouldLockApp,
  verifyPin,
} from '../utils/security';
import type { SecuritySettings } from '../utils/security';

export interface UseSecurityGateResult {
  securityCheckComplete: boolean;
  showPinEntry: boolean;
  pinInput: string;
  setPinInput: (value: string) => void;
  securitySettings: SecuritySettings | null;
  handlePinVerify: () => Promise<void>;
  handlePinCancel: () => void;
}

export interface UseSecurityGateOptions {
  /**
   * Alarm abort edildiğinde deferred security'yi resume etmek için çağrılır.
   */
  onPinSuccess?: () => void;
}

/**
 * Ox Alpha Flux v4.0 (V-02 Hardened): Güvenlik kapısı (PIN/biometric) hook'u.
 *
 * Davranış sözleşmesi:
 * - `isAuthenticated` true olduğunda ve security açıksa, önce biometric dene
 * - Biometric başarısızsa veya PIN modundaysa, PIN giriş modalını göster
 * - PIN doğruysa securityCheckComplete=true yap, modalı kapat, last active güncelle
 * - PIN yanlışsa input temizlenir ve hata alert gösterilir
 * - AppState dinlenir: uygulama arka plana (background/inactive) geçtiğinde an damgalanır
 * - Uygulama ön plana (active) döndüğünde `lockTimeout` aşılmışsa otomatik yeniden kilitlenir
 */
export function useSecurityGate(options: UseSecurityGateOptions = {}): UseSecurityGateResult {
  const { isAuthenticated } = useAuth();
  const { language } = useLanguage();
  const { showError } = useAlert();

  const [securityCheckComplete, setSecurityCheckComplete] = useState(false);
  const [showPinEntry, setShowPinEntry] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [securitySettings, setSecuritySettings] = useState<SecuritySettings | null>(null);

  // Güvenlik kontrolü mantığı (Cold start ve AppState active dönüşleri için)
  const performGateCheck = useCallback(async (isResume: boolean = false) => {
    if (!isAuthenticated) {
      setSecurityCheckComplete(true);
      setShowPinEntry(false);
      return;
    }

    const secSettings = await getSecuritySettings();
    if (!secSettings || !secSettings.securityEnabled || secSettings.securityType === 'none') {
      setSecuritySettings(secSettings);
      setSecurityCheckComplete(true);
      setShowPinEntry(false);
      return;
    }

    setSecuritySettings(secSettings);

    // Arka plandan dönüşte (resume) zaman aşımını kontrol et
    if (isResume) {
      const lastActiveTime = await getLastActiveTime();
      const shouldLock = await shouldLockApp(secSettings.lockTimeout, lastActiveTime ?? undefined);
      if (!shouldLock) {
        // Süre dolmamış, kilit açmaya gerek yok
        setSecurityCheckComplete(true);
        return;
      }
    }

    // Uygulama kilitlenmeli (Fail-Closed)
    setSecurityCheckComplete(false);

    // Biyometrik kontrol
    if (secSettings.securityType === 'biometric' || secSettings.securityType === 'both') {
      const bioResult = await authenticateWithBiometrics();
      if (bioResult.success) {
        await updateLastActiveTime();
        setSecurityCheckComplete(true);
        setShowPinEntry(false);
        return;
      }
      // Biyometrik başarısız veya iptal edildiyse, PIN gerekli
      setShowPinEntry(true);
      return;
    }

    // PIN gerekli
    if (secSettings.securityType === 'pin') {
      setShowPinEntry(true);
    }
  }, [isAuthenticated]);

  // 1. Cold start / Initial Mount kontrolü
  useEffect(() => {
    performGateCheck(false);
  }, [performGateCheck]);

  // 2. AppState Listener — Arka plana atılma ve geri dönüşlerde re-lock
  useEffect(() => {
    const handleAppStateChange = async (nextAppState: AppStateStatus) => {
      if (nextAppState === 'background' || nextAppState === 'inactive') {
        await updateLastActiveTime();
      } else if (nextAppState === 'active') {
        await performGateCheck(true);
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => {
      subscription.remove();
    };
  }, [performGateCheck]);

  const handlePinVerify = useCallback(async () => {
    if (!pinInput || pinInput.length < 4) {
      showError(
        language === 'tr' ? 'Geçersiz PIN' : 'Invalid PIN',
        language === 'tr' ? 'PIN en az 4 haneli olmalı.' : 'PIN must be at least 4 digits.'
      );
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
      showError(
        language === 'tr' ? 'Yanlış PIN' : 'Incorrect PIN',
        result.error ||
          (language === 'tr' ? 'Girdiğiniz PIN doğru değil.' : 'The PIN you entered is incorrect.')
      );
      if (!result.success) {
        setPinInput('');
      }
    }
  }, [pinInput, language, options, showError]);

  const handlePinCancel = useCallback(() => {
    setPinInput('');
    setShowPinEntry(false);
  }, []);

  return {
    securityCheckComplete,
    showPinEntry,
    pinInput,
    setPinInput,
    securitySettings,
    handlePinVerify,
    handlePinCancel,
  };
}
