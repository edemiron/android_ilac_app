/**
 * useSettingsController — SettingsScreen Presenter Hook
 *
 * Design Pattern: Presenter / Controller
 * Genel ayarlar, profil, hesap modalı, tema, dil, bildirimler, dev mode sayacı,
 * FAQ ve JSON yedekleme akışlarını UI bileşeninden izole eder.
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSettingsScreen } from '../../../hooks/useSettingsScreen';
import { useLanguage } from '../../../contexts/LanguageContext';
import { useAlert } from '../../../contexts/AlertContext';
import { useMedicineStore } from '../../../stores/medicineStore';
import {
  createBackupPayload,
  shareBackup,
  parseAndValidateBackupJson,
  buildRestoreSyncData,
} from '../../../services/backupRestoreService';
import * as Clipboard from 'expo-clipboard';
import { createScopedLogger } from '../../../utils/logger';
import { DEV_MODE_TAP_COUNT, isDevModeTapExpired } from '../helpers';

const log = createScopedLogger('SettingsController');

export function useSettingsController() {
  const base = useSettingsScreen();
  const { t, language } = useLanguage();
  const { showAlert, showError, showInfo } = useAlert();

  const [isDevMode, setIsDevMode] = useState(false);
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [showBatteryModal, setShowBatteryModal] = useState(false);
  const tapCountRef = useRef(0);
  const lastTapTimeRef = useRef(0);

  // Dev mode durumunu AsyncStorage'dan oku (kalıcı)
  useEffect(() => {
    AsyncStorage.getItem('dev-mode')
      .then(val => {
        if (val === 'true') setIsDevMode(true);
      })
      .catch(err => {
        log.debug('Failed to read dev-mode from storage', err);
      });
  }, []);

  const handleAccountPress = useCallback(() => {
    setShowAccountModal(true);
  }, []);

  const handleCloseAccountModal = useCallback(() => {
    setShowAccountModal(false);
  }, []);

  const handleBatteryPress = useCallback(() => {
    setShowBatteryModal(true);
  }, []);

  const handleCloseBatteryModal = useCallback(() => {
    setShowBatteryModal(false);
  }, []);

  const handleVersionPress = useCallback(() => {
    const now = Date.now();

    if (isDevModeTapExpired(lastTapTimeRef.current, now)) {
      tapCountRef.current = 0;
    }

    lastTapTimeRef.current = now;
    tapCountRef.current += 1;

    if (tapCountRef.current >= DEV_MODE_TAP_COUNT) {
      tapCountRef.current = 0;
      const newDevMode = !isDevMode;
      setIsDevMode(newDevMode);
      AsyncStorage.setItem('dev-mode', newDevMode ? 'true' : 'false').catch(() => {});

      showInfo(
        newDevMode
          ? language === 'tr'
            ? 'Geliştirici Modu Açık'
            : 'Developer Mode Enabled'
          : language === 'tr'
            ? 'Geliştirici Modu Kapalı'
            : 'Developer Mode Disabled',
        newDevMode
          ? language === 'tr'
            ? 'Geliştirici test seçenekleri artık görünür.'
            : 'Developer test options are now visible.'
          : language === 'tr'
            ? 'Geliştirici test seçenekleri gizlendi.'
            : 'Developer test options are now hidden.'
      );
    }
  }, [isDevMode, language, showInfo]);

  const handleFAQPress = () => {
    showAlert({
      type: 'info',
      title: language === 'tr' ? 'Sıkça sorulan sorular' : 'Frequently asked questions',
      message:
        language === 'tr'
          ? '1. Alarm çalmadığında ne yapmalıyım?\nAyarlardan pil optimizasyonunu kapatın ve bildirim izinlerini verin.\n\n2. Verilerim bulutta saklanıyor mu?\nEvet, Google hesabınızla giriş yaptığınızda tüm ilaçlarınız otomatik eşitlenir.'
          : '1. What if alarms do not ring?\nDisable battery optimization in settings and allow notifications.\n\n2. Are my data backed up?\nYes, when signed in with Google, your meds sync automatically.',
      buttons: [{ text: language === 'tr' ? 'Anladım' : 'Got it' }],
    });
  };

  const handleExportBackup = async () => {
    const state = useMedicineStore.getState();
    const payload = createBackupPayload(
      state.medicines,
      state.reminderTimes,
      state.medicineLogs,
      state.settings
    );
    const result = await shareBackup(payload);
    if (result.success && result.copiedToClipboard) {
      showInfo(
        language === 'tr' ? 'Yedek Panoya Kopyalandı' : 'Backup Copied to Clipboard',
        language === 'tr'
          ? 'Yedekleme verileriniz panoya kopyalandı. İstediğiniz yere yapıştırıp saklayabilirsiniz.'
          : 'Your backup data has been copied to the clipboard. You can paste and save it anywhere.'
      );
    } else if (!result.success && result.error !== 'cancelled') {
      showError(
        language === 'tr' ? 'Yedekleme Hatası' : 'Backup Error',
        result.error ||
          (language === 'tr'
            ? 'Yedekleme dosyası oluşturulamadı.'
            : 'Failed to create backup file.')
      );
    }
  };

  const handleImportBackup = async () => {
    try {
      const clipboardContent = await Clipboard.getStringAsync();
      if (!clipboardContent || !clipboardContent.trim().startsWith('{')) {
        showAlert({
          type: 'info',
          title: language === 'tr' ? 'Yedekten Geri Yükle' : 'Restore from Backup',
          message:
            language === 'tr'
              ? 'Geri yükleme yapmak için öncelikle aldığınız JSON yedeğini panoya kopyalayın (Kopyala), ardından bu butona tekrar dokunun.'
              : 'To restore your data, copy your JSON backup to the clipboard first, then tap this button again.',
          buttons: [{ text: language === 'tr' ? 'Anladım' : 'Got it' }],
        });
        return;
      }

      const validation = parseAndValidateBackupJson(clipboardContent);
      if (!validation.isValid || !validation.payload) {
        showError(
          language === 'tr' ? 'Geçersiz Yedek Paketi' : 'Invalid Backup Package',
          validation.error ||
            (language === 'tr'
              ? 'Panodaki veri geçerli bir yedek formatı içermiyor.'
              : 'Clipboard data does not contain a valid backup format.')
        );
        return;
      }

      const { summary, payload } = validation;
      showAlert({
        type: 'warning',
        title: language === 'tr' ? 'Yedek Geri Yüklensin mi?' : 'Restore Backup?',
        message:
          language === 'tr'
            ? `Panoda geçerli bir yedek bulundu:\n\n💊 İlaçlar: ${summary?.medicineCount ?? 0} adet\n⏰ Hatırlatıcılar: ${summary?.reminderCount ?? 0} adet\n📋 Doz Geçmişi: ${summary?.logCount ?? 0} kayıt\n\nMevcut verileriniz bu yedekle değiştirilecektir. Onaylıyor musunuz?`
            : `A valid backup was found in clipboard:\n\n💊 Medicines: ${summary?.medicineCount ?? 0}\n⏰ Reminders: ${summary?.reminderCount ?? 0}\n📋 Dose Logs: ${summary?.logCount ?? 0}\n\nExisting data will be replaced. Proceed?`,
        buttons: [
          { text: language === 'tr' ? 'Vazgeç' : 'Cancel', style: 'cancel' },
          {
            text: language === 'tr' ? 'Geri Yükle' : 'Restore',
            style: 'destructive',
            onPress: async () => {
              try {
                // Ham setState DEGIL: dogrulama + eski alarmlarin iptali +
                // yeni verinin yeniden planlanmasi + buluta yazilmasi (giris
                // yapilmissa) store'da (restoreFromBackup).
                const restored = await useMedicineStore
                  .getState()
                  .restoreFromBackup(
                    buildRestoreSyncData(payload, useMedicineStore.getState().settings)
                  );
                if (!restored) {
                  showError(
                    language === 'tr' ? 'Geri Yükleme Hatası' : 'Restore Error',
                    language === 'tr'
                      ? 'Yedek doğrulanamadı; mevcut verileriniz değiştirilmedi.'
                      : 'The backup could not be validated; your current data was not changed.'
                  );
                  return;
                }
                showInfo(
                  language === 'tr' ? 'Başarılı' : 'Success',
                  language === 'tr'
                    ? 'Yedek başarıyla geri yüklendi.'
                    : 'Backup restored successfully.'
                );
              } catch (restoreErr) {
                showError(
                  language === 'tr' ? 'Geri Yükleme Hatası' : 'Restore Error',
                  String(restoreErr)
                );
              }
            },
          },
        ],
      });
    } catch (err) {
      log.error('Import backup error', err);
      showError(
        language === 'tr' ? 'Hata' : 'Error',
        language === 'tr' ? 'Yedek panodan okunamadı.' : 'Failed to read backup from clipboard.'
      );
    }
  };

  return {
    ...base,
    t,
    isDevMode,
    showAccountModal,
    handleAccountPress,
    handleCloseAccountModal,
    showBatteryModal,
    handleBatteryPress,
    handleCloseBatteryModal,
    handleVersionPress,
    handleFAQPress,
    handleExportBackup,
    handleImportBackup,
  };
}
