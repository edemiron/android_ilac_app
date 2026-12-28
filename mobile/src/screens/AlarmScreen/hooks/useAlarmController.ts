/**
 * useAlarmController — AlarmScreen Presenter Hook
 *
 * Design Pattern: Presenter / Controller
 * Tam ekran alarm tetikleme, ses, titreşim, TTS sesli okuma, phantom alarm temizliği,
 * Notifee foreground olayları ve ilaç aksiyonlarını UI bileşeninden izole eder.
 */

import { useEffect, useRef, useMemo, useCallback, useState } from 'react';
import { Vibration, Animated, DeviceEventEmitter, NativeModules } from 'react-native';
import { useNavigation, useRoute, RouteProp, CommonActions } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import notifee, { EventType } from '@notifee/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import { format } from 'date-fns';
import { tr, enUS } from 'date-fns/locale';

import { useMedicineStore, whenNotificationWorkSettled } from '../../../stores/medicineStore';
import { STORAGE_KEYS } from '../../../constants';
import { useLanguage } from '../../../contexts/LanguageContext';
import {
  playAlarmSound,
  stopAlarmSound,
  duckAlarmSound,
  unduckAlarmSound,
} from '../../../utils/alarmSoundManager';
import { stopAdvancedSpeaking, speakAlarmNotification } from '../../../utils/advancedSpeech';
import { closeConsentPrompt } from '../../../services/consentPrompt';
import {
  scheduleSnoozeNotification,
  scheduleMedicineNotification,
  dismissNotification,
  cancelMedicineNotifications,
} from '../../../utils/notifications';
// Native AlarmModule'e TEK KOPRU: RN bridge argument sayisini KATI dogruluyor,
// `NativeModules.AlarmModule.*` cagrilarini kodun icine dagitmak yasak.
import {
  cancelNativeAlarmResources,
  cancelNativeAlarmNotification,
  ensureSafeAlarmVolume,
  restoreAlarmVolume,
  stopNativeAlarm,
  ALARM_KIND_MAIN,
  ALARM_KIND_SNOOZE,
  type NativeAlarmKind,
} from '../../../utils/notifications/nativeAlarm';
import {
  getAlarmNotificationId,
  buildSnoozeNotificationId,
} from '../../../utils/notifications/ids';
// "Bu doz bugun zaten alindi mi?" kararinin TEK KAYNAGI. Bu hook'taki eski
// kopya, `medicineId` OR dali yuzunden cok dozlu ilaclarin ikinci alarm
// ekranini aninda kapatiyordu (bkz. src/domain/doseLog.ts).
import { isDoseLogged } from '../../../domain/doseLog';
import { resolveDoseLogTime, resolveRingingDoseAt } from '../../../domain/alarmDose';
import { getDoseSnoozeCount } from '../../../stores/helpers/snoozes';
import { useAlarmHandover } from './useAlarmHandover';
// Alarm cozumlendiginde giris tekillestirme kaydini BIRAK: aksi halde ayni
// doz icin kurulan YENI bir calma (ozellikle 5 saniyelik test alarmi)
// "yinelenme" sanilip susturulur. Gerekce: notifications/alarmDedup.ts.
import { releaseAlarmDedupFor } from '../../../utils/notifications/alarmDedup';
// Alarm zinciri: doz cozumlendikten sonra bir SONRAKI calmanin kurulu
// oldugunu garanti eder (bkz. utils/notifications/continuity.ts).
import { ensureUpcomingAlarms, shouldForceNextDay } from '../../../utils/notifications/continuity';
import { generateId } from '../../../utils/idGenerator';
import { createScopedLogger } from '../../../utils/logger';
import { useReduceMotion } from '../../../hooks/useReduceMotion';
import {
  getInstructionDisplay,
  getInstructionIcon,
  resolveSnoozeRights,
  resolveAlarmVolumeFloor,
} from '../helpers';
import { evaluateMissedDoseAction } from '../../../utils/clinicalSafetyEngine';
import type { RootStackParamList, ReminderTime, Medicine } from '../../../types';

const log = createScopedLogger('AlarmController');

/** Temizlik adimlari icin ust sinir (ms). */
const CLEANUP_TIMEOUT_MS = 1500;

/**
 * Native kopru cagrilari (notifee / TTS / OEM) bazen hic settle etmiyor.
 * Onceden `handleTake` ilk is olarak `await stopAlarm()` yapiyordu; askida kalan
 * tek bir cagri dozun loglanmasini VE ekranin kapanmasini bloke ediyordu
 * ("ses devam etti, ekran acik kaldi"). Artik her temizlik adimi timeout'la
 * sarilir ve hicbiri kullanici akisinin onunde durmaz.
 */
function withTimeout<T>(
  task: Promise<T> | T | undefined,
  label: string,
  ms: number = CLEANUP_TIMEOUT_MS
): Promise<T | undefined> {
  let timer: ReturnType<typeof setTimeout> | undefined;

  const timeout = new Promise<undefined>(resolve => {
    timer = setTimeout(() => {
      log.debug('cleanup adimi zaman asimina ugradi', { label, ms });
      resolve(undefined);
    }, ms);
  });

  const guarded = Promise.resolve(task).catch(error => {
    log.debug('cleanup adimi reddedildi', { label, error });
    return undefined;
  });

  return Promise.race([guarded, timeout]).finally(() => {
    // Timer'i mutlaka temizle: aksi halde her temizlik adimi arkasinda
    // 1.5 sn'lik bekleyen bir zamanlayici birakiyor.
    if (timer) {
      clearTimeout(timer);
    }
  });
}

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type RouteProps = RouteProp<RootStackParamList, 'Alarm'>;

export function useAlarmController() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteProps>();
  const {
    medicineId = 'test-medicine',
    reminderTimeId = 'test-reminder',
    scheduledTime = new Date().toISOString(),
    snoozeCount: routeSnoozeCount,
    originalScheduledTime: routeOriginalScheduledTime,
    isSnooze: routeIsSnooze,
    snoozeId: routeSnoozeId,
  } = (route.params as any) || {};
  // Varsayilansiz hali: `scheduledTime` yoksa her render yeni bir deger alir, bagimlilik olamaz.
  const routeScheduledTime: string | undefined = (route.params as any)?.scheduledTime;

  /**
   * Ekrani ACAN alarmin turu.
   *
   * KRITIK: erteleme alarmi native tarafta AYRI bir requestCode/bildirim
   * uzayinda yasiyor (bkz. utils/notifications/nativeAlarm.ts). Yanlis turu
   * iptal etmek iki sekilde zarar verir:
   *   - Erteleme ekraninda ANA turu iptal etmek → bir sonraki dozun native
   *     alarmini dusurur (kilit ekrani uyandirmasi kaybolur).
   *   - Erteleme turunu HIC iptal etmemek → arkada ARMED bir alarm ve integer
   *     id'li tam ekran tasiyici bildirim kalir (hayalet alarm).
   */
  const isSnoozeAlarm = routeIsSnooze === true || routeIsSnooze === 'true';
  const alarmKind: NativeAlarmKind = isSnoozeAlarm ? ALARM_KIND_SNOOZE : ALARM_KIND_MAIN;

  const { t, language } = useLanguage();
  const dateLocale = language === 'tr' ? tr : enUS;

  const {
    getMedicineById,
    getReminderTimesForMedicine,
    logMedicineTaken,
    logMedicineSkipped,
    logMedicineMissed,
    dismissAlarm,
    settings,
    createSnooze,
    snoozes,
    doseSnoozeCounts,
  } = useMedicineStore();

  const isTestMode = medicineId === 'test-medicine';

  // Açık rıza penceresi (Modal) alarmın üstünde kalmasın; karar verilmemiş sayılır. App.tsx'te
  // değil burada: React Navigation alarm bağlantısından bu ekranı doğrudan da açar.
  useEffect(() => closeConsentPrompt(false), []);

  /**
   * Bu alarmin notifee bildirim kimligi.
   *
   * Erteleme bildirimi 3 parametreli `snooze-<med>-<rt>-<snoozeId>` kimligini
   * tasir. `snoozeId` route'a ANCAK bildirim yolundan gelir; native
   * `AlarmReceiver` yolu yalnizca turu tasiyabiliyor (native alarm intent'i
   * snoozeId bilmiyor). O durumda kimlik store'daki aktif ertelemeden
   * cozumlenir — aksi halde erteleme bildirimi ekranda kalir.
   */
  const activeNotificationId = useMemo(() => {
    if (!isSnoozeAlarm) {
      return getAlarmNotificationId(medicineId, reminderTimeId);
    }
    if (routeSnoozeId) {
      return buildSnoozeNotificationId(medicineId, reminderTimeId, routeSnoozeId);
    }
    const activeSnooze = (snoozes || []).find(
      s => s.isActive && s.medicineId === medicineId && s.reminderTimeId === reminderTimeId
    );
    return activeSnooze?.notificationId ?? getAlarmNotificationId(medicineId, reminderTimeId);
  }, [isSnoozeAlarm, routeSnoozeId, medicineId, reminderTimeId, snoozes]);

  const [storageMedicine, setStorageMedicine] = useState<Medicine | null>(null);

  useEffect(() => {
    if (!isTestMode && !getMedicineById(medicineId)) {
      AsyncStorage.getItem(STORAGE_KEYS.MEDICINE_STORAGE)
        .then(raw => {
          if (raw) {
            const parsed = JSON.parse(raw);
            const list: Medicine[] = parsed?.state?.medicines || [];
            const found = list.find(m => m.id === medicineId);
            if (found) setStorageMedicine(found);
          }
        })
        .catch(() => undefined);
    }
  }, [medicineId, isTestMode, getMedicineById]);

  // Tam ekran alarm da AÇIKÇA test olarak görünür: eskiden gerçek bir doz gibi
  // "Aspirin 500mg / Yemekten sonra" yazıyordu ve testten ayırt edilemiyordu.
  const testMedicine: Medicine = useMemo(
    () => ({
      id: 'test-medicine',
      name: language === 'tr' ? '🧪 TEST ALARMI' : '🧪 TEST ALARM',
      dosage: language === 'tr' ? 'Gerçek doz değil' : 'Not a real dose',
      frequency: 2,
      instructions: 'any_time' as const,
      color: '#FF6B6B',
      startDate: '2024-01-01T00:00:00.000Z',
      isActive: true,
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
      requireBarcodeOnTake: false,
      barcode: '',
    }),
    [language]
  );

  const medicine = isTestMode
    ? testMedicine
    : getMedicineById(medicineId) || storageMedicine || undefined;
  const reminderTimes = medicine && !isTestMode ? getReminderTimesForMedicine(medicine.id) : [];
  const currentReminderTime = reminderTimes.find(rt => rt.id === reminderTimeId);
  const doseClockTime = currentReminderTime?.time;

  const snoozeDuration = settings.snoozeDuration || 5;
  const maxSnoozeCount = settings.maxSnoozeCount || 3;

  // Bu calmanin ait oldugu dozun kendi zamani. Hak, dozun zamanina gore sayilir: her erteleme
  // yeni bir saatte calar, calma saatine gore saymak hakki her calmada bastan baslatirdi.
  const resolveDoseTime = () =>
    resolveDoseLogTime({
      originalScheduledTime: routeOriginalScheduledTime,
      scheduledTime,
      isSnooze: isSnoozeAlarm,
      reminderTime: doseClockTime,
    });
  const currentSnoozeCount = getDoseSnoozeCount(
    doseSnoozeCounts,
    reminderTimeId,
    resolveDoseTime(),
    routeSnoozeCount
  );

  // Karar `helpers.resolveSnoozeRights` icinde — TEK KAYNAK.
  // Eskiden bu iki satirin uzerine dozu sessizce atlayan iki dal kurulmustu.
  const { canSnooze, remainingSnoozes } = resolveSnoozeRights(currentSnoozeCount, maxSnoozeCount);

  const pulseAnim = useRef(new Animated.Value(1)).current;
  // Yalniz dekoratif nabiz icin; ses/titresim/TTS bu tercihten etkilenmez.
  const reduceMotion = useReduceMotion();
  const vibrationIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const ttsTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isStoppedRef = useRef<boolean>(false);
  const isSnoozingRef = useRef<boolean>(false);
  const processTakeRef = useRef<() => Promise<void>>(() => Promise.resolve());
  const hasStartedAudioRef = useRef<boolean>(false);
  const { isVisible, canPlaySound } = useAlarmHandover();

  const [skipModalVisible, setSkipModalVisible] = useState(false);
  // Artirildiginda ses/titresim/TTS effect'i yeniden calisir (atlama iptali).
  const [alarmRestartNonce, setAlarmRestartNonce] = useState(0);

  // Pulse animasyonu (sistemde "hareketi azalt" aciksa durgun)
  useEffect(() => {
    if (reduceMotion) {
      pulseAnim.setValue(1);
      return;
    }
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();

    return () => pulse.stop();
  }, [pulseAnim, reduceMotion]);

  // Güvenli Alarm Kapatma ve Ana Ekrana Dönüş
  const closeAlarmScreen = useCallback(() => {
    log.info('closeAlarmScreen cagirildi');
    dismissAlarm();

    // Bu çalma bitti. Kaydı bırakmazsak `INGRESS_WINDOW_MS` boyunca aynı doz
    // için gelen YENİ bir çalma yinelenme sayılıp hiç açılmaz.
    releaseAlarmDedupFor({
      medicineId,
      reminderTimeId,
      isSnooze: isSnoozeAlarm ? 'true' : 'false',
      snoozeId: routeSnoozeId,
    });

    // 1. Navigasyonu ONCE yap: native temizlik askida kalsa bile ekran kapanir.
    //    reset kullaniyoruz — goBack, ustuste binmis ikinci bir Alarm ekranini
    //    ortaya cikarabiliyordu.
    try {
      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{ name: 'Main' }],
        })
      );
    } catch (_e) {
      try {
        if (navigation.canGoBack()) {
          navigation.goBack();
        }
      } catch (_e2) {
        log.error('closeAlarmScreen error', _e2);
      }
    }

    // 2. Kilit ekrani bayraklarini arka planda sifirla — alarm bittikten sonra
    //    uygulama kilit ekraninda gorunur kalmasin. Await EDILMEZ.
    void withTimeout(NativeModules.AlarmModule?.clearLockScreenFlags?.(), 'clearLockScreenFlags');
    void withTimeout(restoreAlarmVolume(), 'restoreAlarmVolume');
  }, [dismissAlarm, navigation, medicineId, reminderTimeId, isSnoozeAlarm, routeSnoozeId]);

  // Ses/titresim/TTS'i ANINDA kes. Await yok: kopru askida kalsa bile UI akisi durmaz.
  const stopAlarmAudio = useCallback(() => {
    isStoppedRef.current = true;
    hasStartedAudioRef.current = false;

    if (vibrationIntervalRef.current) {
      clearInterval(vibrationIntervalRef.current);
      vibrationIntervalRef.current = null;
    }

    if (ttsTimeoutRef.current) {
      clearTimeout(ttsTimeoutRef.current);
      ttsTimeoutRef.current = null;
    }

    Vibration.cancel();

    void withTimeout(stopAdvancedSpeaking(), 'stopAdvancedSpeaking');
    void withTimeout(stopAlarmSound(), 'stopAlarmSound');
    void withTimeout(stopNativeAlarm(), 'stopNativeAlarm');
    void withTimeout(restoreAlarmVolume(), 'restoreAlarmVolume');
  }, []);

  // Bu doza ait bildirimleri HEDEFE YONELIK iptal et.
  // Blanket cancelAllNotifications / dismissAll KULLANILMIYOR: bakici, SOS ve
  // son kullanma bildirimlerini de siliyordu.
  const clearAlarmNotifications = useCallback(async () => {
    await withTimeout(
      notifee.cancelDisplayedNotification(activeNotificationId),
      'cancelDisplayedNotification'
    );
    await withTimeout(notifee.cancelNotification(activeNotificationId), 'cancelNotification');

    // AlarmReceiver'in NotificationManagerCompat ile attigi tam ekran tasiyici
    // bildirim integer id'li; notifee onu goremez, kullanici da kapatamiyordu.
    // Native AlarmManager'da bekleyen donanim alarmi da ayni requestCode'dan
    // turer. Ikisini de TEK KOPRUDEN, dogru `alarmKind` ile iptal ediyoruz.
    await withTimeout(
      cancelNativeAlarmResources({ medicineId, reminderTimeId }, alarmKind),
      'cancelNativeAlarmResources'
    );
  }, [medicineId, reminderTimeId, activeNotificationId, alarmKind]);

  // Birlesik durdurucu (handleSkip / handleSnooze / foreground event'ler icin).
  const stopAlarm = useCallback(async () => {
    log.debug('stopAlarm basladi');
    stopAlarmAudio();
    await clearAlarmNotifications();
    Vibration.cancel();
    log.debug('stopAlarm bitti');
  }, [stopAlarmAudio, clearAlarmNotifications]);

  // Alarm ekranı GÖRÜNÜNCE bu doza ait bildirimleri kapat. Ekranın kurulmuş olması yetmez:
  // kilitli telefonda onu öne getirecek olan bu bildirimlerdir (bkz. useAlarmHandover).
  useEffect(() => {
    if (!isVisible) return;
    void withTimeout(dismissNotification(activeNotificationId), 'mount.dismissNotification');
    void withTimeout(
      cancelNativeAlarmNotification({ medicineId, reminderTimeId }, alarmKind),
      'mount.cancelNativeAlarmNotification'
    );
    log.debug('Alarm ekrani acildi, bu doza ait bildirimler kapatildi', {
      activeNotificationId,
      alarmKind,
    });
  }, [isVisible, medicineId, reminderTimeId, activeNotificationId, alarmKind]);

  // Native bildirimdeki "İlacı Aldım" / "Ertele" düğmesi bu dozu çözdü: ekranı kapat.
  // `stopAlarm` KULLANILMAZ: düğmenin ya da doz kaydının yeni kurduğu alarmı da silerdi.
  useEffect(() => {
    const subscription = DeviceEventEmitter.addListener(
      'OnAlarmAction',
      (event: { medicineId?: string; reminderTimeId?: string }) => {
        if (event?.medicineId !== medicineId || event?.reminderTimeId !== reminderTimeId) return;
        stopAlarmAudio();
        void withTimeout(
          notifee.cancelDisplayedNotification(activeNotificationId),
          'nativeAction.cancelDisplayedNotification'
        );
        closeAlarmScreen();
      }
    );
    return () => subscription.remove();
  }, [medicineId, reminderTimeId, activeNotificationId, stopAlarmAudio, closeAlarmScreen]);

  // KADEME 3 Mount Auto-Dismiss Guard:
  // Eğer bu ilaç/doz bugün zaten alınmış veya atlanmışsa ses çalmadan anında ekranı kapat
  useEffect(() => {
    if (isTestMode) return;

    const storeLogs = useMedicineStore.getState().medicineLogs || [];
    // ⚠️ v1.7.4 — karar `domain/doseLog.ts`te. Eski kopya `reminderTimeId`
    // TUTMASA BILE `medicineId` esitse true donuyordu; ilacin sabah dozu
    // alinmis olan kullanici aksam alarm ekranini goremiyordu (ekran acilip
    // ses calmadan aninda kapaniyordu).
    // Gun, calmanin ait oldugu gundur: gece yarisini gecen 23:59 alarmi dunun dozudur.
    const doseAt = resolveRingingDoseAt(
      {
        scheduledTime: routeScheduledTime,
        originalScheduledTime: routeOriginalScheduledTime,
        isSnooze: isSnoozeAlarm,
      },
      doseClockTime,
      new Date()
    );
    const isAlreadyLogged = isDoseLogged(storeLogs, { reminderTimeId, medicineId }, doseAt);

    if (isAlreadyLogged) {
      log.warn('AlarmScreen Mount Guard: İlaç bugün zaten alınmış/atlanmış, ekran kapatılıyor', {
        medicineId,
        reminderTimeId,
      });
      stopAlarm();
      closeAlarmScreen();
    }
  }, [
    isTestMode,
    medicineId,
    reminderTimeId,
    routeScheduledTime,
    routeOriginalScheduledTime,
    isSnoozeAlarm,
    doseClockTime,
    stopAlarm,
    closeAlarmScreen,
  ]);

  // Foreground bildirim olayları dinleyicisi
  useEffect(() => {
    const unsubscribe = notifee.onForegroundEvent(async ({ type, detail }) => {
      log.debug('Foreground event alindi', {
        type,
        notificationId: detail.notification?.id,
        pressAction: detail.pressAction?.id,
      });

      if (type === EventType.ACTION_PRESS) {
        const actionId = detail.pressAction?.id;
        const notificationMedicineId = detail.notification?.data?.medicineId as string;

        if (
          notificationMedicineId === medicineId ||
          detail.notification?.id?.includes(medicineId)
        ) {
          log.debug('Bu alarm icin action algilandi, ses durduruluyor', { actionId });
          await stopAlarm();
          closeAlarmScreen();
        }
      }

      if (type === EventType.DISMISSED) {
        const notificationMedicineId = detail.notification?.data?.medicineId as string;
        if (
          notificationMedicineId === medicineId ||
          detail.notification?.id?.includes(medicineId)
        ) {
          log.debug('Notification dismissed, ses durduruluyor');
          await stopAlarm();
        }
      }
    });

    return () => unsubscribe();
  }, [medicineId, stopAlarm, dismissAlarm, navigation]);

  // Phantom alarm koruması (store hydration süresine izin vermek için 2.5s tolerans tanır)
  useEffect(() => {
    if (!medicine && !isTestMode) {
      const timer = setTimeout(() => {
        // 2.5s sonra hala bulunamadıysa phantom alarm olarak kapat
        const currentStoreMed = useMedicineStore.getState().getMedicineById(medicineId);
        if (!currentStoreMed) {
          log.debug('PHANTOM ALARM ALGILANDI - Ilac bulunamadi, kapatiliyor', { medicineId });
          isStoppedRef.current = true;
          void stopAlarm();
          cancelMedicineNotifications(medicineId);
          closeAlarmScreen();
        }
      }, 2500);

      return () => {
        clearTimeout(timer);
      };
    }
    return undefined;
  }, [medicine, isTestMode, medicineId, stopAlarm, closeAlarmScreen]);

  // Titreşim, ses ve TTS döngüsü
  useEffect(() => {
    if (!medicine && !isTestMode) {
      log.debug('Ilac bulunamadi, ses/titresim baslatilmiyor');
      return;
    }

    if (!canPlaySound) {
      log.debug('Ekran gorunmuyor, alarmi native servis caliyor');
      return;
    }

    if (isStoppedRef.current) {
      log.debug('Alarm zaten durduruldu, ses/titresim baslatilmiyor');
      return;
    }

    if (hasStartedAudioRef.current) {
      log.debug('Audio ve titresim zaten baslatildi, tekrar baslatilmiyor');
      return;
    }
    hasStartedAudioRef.current = true;

    isStoppedRef.current = false;
    const vibrationPattern = [0, 500, 500, 500];

    if (settings.vibrationEnabled && !isStoppedRef.current) {
      Vibration.vibrate(vibrationPattern);
    }

    vibrationIntervalRef.current = setInterval(() => {
      if (isStoppedRef.current) {
        if (vibrationIntervalRef.current) {
          clearInterval(vibrationIntervalRef.current);
          vibrationIntervalRef.current = null;
        }
        return;
      }
      if (settings.vibrationEnabled) {
        Vibration.vibrate(vibrationPattern);
      }
    }, 2000);

    ReactNativeHapticFeedback.trigger('notificationWarning', {
      enableVibrateFallback: true,
      ignoreAndroidSystemSettings: false,
    });

    if (!isStoppedRef.current) {
      // DEMİR KUBBE EL SIKIŞMASI: Arka planda native AlarmAudioService çalıyorsa
      // UI başarıyla yüklendiği için sesi UI yöneticisine (TTS ve ducking desteğiyle) devreder.
      void stopNativeAlarm();
      // Ses kalkani yalnizca HAYATI ilaclarda: digerlerinde kullanicinin
      // sectigi seviye gecerlidir (bkz. helpers.resolveAlarmVolumeFloor).
      const volumeFloor = resolveAlarmVolumeFloor(medicine);
      if (volumeFloor !== null) {
        void ensureSafeAlarmVolume(volumeFloor);
      }
      playAlarmSound(settings.alarmVolume ?? 80, settings.alarmSound ?? 'soft_chime');
    }

    if (medicine) {
      const speakReminder = async () => {
        if (isStoppedRef.current) {
          log.debug('Alarm durduruldu, TTS baslatilmiyor');
          return;
        }
        try {
          // Audio Ducking: TTS konuşurken alarm zil sesini %25 seviyesine indir
          duckAlarmSound(0.25);
          await speakAlarmNotification(
            medicine.name,
            medicine.dosage,
            medicine.instructions,
            language,
            {
              ttsEnabled: settings.ttsEnabled,
              ttsVolume: settings.ttsVolume,
              ttsRepeatCount: settings.ttsRepeatCount,
              ttsSpeechRate: settings.ttsSpeechRate,
              ttsSpeakMedicineName: settings.ttsSpeakMedicineName,
              ttsSpeakDosage: settings.ttsSpeakDosage,
              ttsSpeakInstructions: settings.ttsSpeakInstructions,
            }
          );
        } catch (error) {
          log.debug('TTS hatasi', { error });
        } finally {
          // Konuşma bittiğinde alarm sesini orijinal seviyesine geri aç
          unduckAlarmSound();
        }
      };
      ttsTimeoutRef.current = setTimeout(speakReminder, 1000);
    }

    return () => {
      hasStartedAudioRef.current = false;
      if (ttsTimeoutRef.current) {
        clearTimeout(ttsTimeoutRef.current);
        ttsTimeoutRef.current = null;
      }
      if (vibrationIntervalRef.current) {
        clearInterval(vibrationIntervalRef.current);
        vibrationIntervalRef.current = null;
      }
      Vibration.cancel();
      unduckAlarmSound();
      stopAdvancedSpeaking();
      stopAlarmSound();
    };
  }, [
    medicine,
    isTestMode,
    medicineId,
    settings.vibrationEnabled,
    settings.alarmVolume,
    settings.ttsEnabled,
    settings.ttsVolume,
    settings.ttsRepeatCount,
    settings.ttsSpeakMedicineName,
    settings.ttsSpeakDosage,
    settings.ttsSpeakInstructions,
    language,
    alarmRestartNonce,
    canPlaySound,
  ]);

  /**
   * Doz cozumlendikten sonra bu ilacin SONRAKI alarminin kurulu oldugunu
   * garanti eder.
   *
   * Sonraki calmayi store kurar (`logMedicine*` -> `_cleanupNotifications`).
   * Bu ekranin kendi `clearAlarmNotifications` cagrisi ise ayni bildirim
   * kimligini iptal ettigi icin, store'un kurdugu alarmi SONRADAN dusurebilir.
   * O yuzden: once store'un isi bitsin, sonra eksik kalan varsa kurulsun.
   * `ensureUpcomingAlarms` yikici degildir; kurulu alarma dokunmaz.
   */
  const rearmNextOccurrence = useCallback(async () => {
    if (isTestMode) return;
    try {
      await whenNotificationWorkSettled();
      await ensureUpcomingAlarms(useMedicineStore.getState(), 'alarm-screen');
    } catch (e) {
      log.debug('Alarm yeniden planlama hatasi', { error: e });
    }
  }, [isTestMode]);

  const processTake = useCallback(() => {
    // Gun, alarmin PLANLANDIGI gundur (bkz. domain/alarmDose.ts).
    const logTime = resolveDoseLogTime({
      originalScheduledTime: routeOriginalScheduledTime,
      scheduledTime,
      isSnooze: isSnoozeAlarm,
      reminderTime: currentReminderTime?.time,
    });
    log.debug('handleTake called', { isTestMode, reminderTimeId, logTime, medicineId });

    if (!isTestMode) {
      logMedicineTaken(reminderTimeId, logTime, medicineId);
    }

    // Ekrani HEMEN kapat — bildirim temizligi ve yeniden planlama arkada surer.
    closeAlarmScreen();

    void (async () => {
      await clearAlarmNotifications();

      // Sonraki calmayi store kuruyor (`_cleanupNotifications` zinciri);
      // yukaridaki temizlik onu dusurmus olabilecegi icin burada dogrulanir.
      await rearmNextOccurrence();
    })();
  }, [
    isSnoozeAlarm,
    currentReminderTime,
    isTestMode,
    reminderTimeId,
    medicineId,
    logMedicineTaken,
    closeAlarmScreen,
    clearAlarmNotifications,
    rearmNextOccurrence,
    routeOriginalScheduledTime,
    scheduledTime,
  ]);

  useEffect(() => {
    processTakeRef.current = async () => processTake();
  });

  /**
   * "Simdi Al".
   *
   * KRITIK SIRA: sesi kes -> dozu logla -> ekrani kapat -> temizligi arkada yap.
   * Onceden ilk satir `await stopAlarm()` idi; icindeki native cagrilardan biri
   * settle etmezse doz hic loglanmiyor ve ekran hic kapanmiyordu.
   */
  const handleTake = () => {
    log.info('handleTake basildi');
    stopAlarmAudio();
    try {
      processTake();
    } catch (e) {
      log.error('processTake error in handleTake', e);
      closeAlarmScreen();
    }
  };

  const handleSkip = () => {
    // Neden secilirken alarm SUSAR ama bildirim YERINDE KALIR.
    //
    // Eskiden burada bildirim de temizleniyordu. Kullanici neden penceresini
    // IPTAL ederse (yanlislikla "Atla"ya basti) alarm sessiz, bildirim
    // silinmis ve doz kayitsiz kaliyordu: hasta hicbir sey yapmadigi halde
    // hatirlatma kayboluyordu. Temizlik artik yalnizca ONAYDA yapilir
    // (`handleConfirmSkip`); iptalde alarm geri baslar (`handleCancelSkip`).
    stopAlarmAudio();
    setSkipModalVisible(true);
  };

  /** Neden penceresi iptal edildi: doz hala bekliyor, alarm KALDIGI YERDEN surer. */
  const handleCancelSkip = () => {
    setSkipModalVisible(false);
    isStoppedRef.current = false;
    setAlarmRestartNonce(nonce => nonce + 1);
  };

  const handleConfirmSkip = (reason: string, customNote?: string) => {
    setSkipModalVisible(false);
    // Gun, alarmin PLANLANDIGI gundur (bkz. domain/alarmDose.ts).
    const logTime = resolveDoseLogTime({
      originalScheduledTime: routeOriginalScheduledTime,
      scheduledTime,
      isSnooze: isSnoozeAlarm,
      reminderTime: currentReminderTime?.time,
    });
    log.debug('handleConfirmSkip called', {
      isTestMode,
      reminderTimeId,
      logTime,
      medicineId,
      reason,
    });

    if (!isTestMode) {
      logMedicineSkipped(reminderTimeId, logTime, medicineId, customNote, reason, customNote);
    }

    // Ekrani HEMEN kapat — temizlik ve yeniden planlama arkada surer.
    closeAlarmScreen();

    void (async () => {
      await clearAlarmNotifications();

      // Sonraki calmayi store kuruyor (`_cleanupNotifications` zinciri);
      // yukaridaki temizlik onu dusurmus olabilecegi icin burada dogrulanir.
      await rearmNextOccurrence();
    })();
  };

  const handleSnooze = async () => {
    if (isSnoozingRef.current) {
      log.debug('handleSnooze zaten çalışıyor, atlanıyor');
      return;
    }

    // ⚠️ v1.7.7 — SESSIZ ATLAMA KALDIRILDI. N HAK = N ERTELEME.
    // ══════════════════════════════════════════════════════════════════════
    // Burada iki dal vardi ve ikisi de `handleSkip()` cagiriyordu:
    //
    //   1. `!canSnooze` → atla.  Buton `!canSnooze` iken "disabled" GORUNUYOR
    //      ama `onPress` hala bagliydi. Yani "Erteleme hakkin bitti" yazan bir
    //      butona dokunmak dozu ATLANDI olarak kaydediyordu.
    //   2. `remainingSnoozes === 1` → atla.  `maxSnoozeCount = 3` iken
    //      kullanici UCUNCU erteleme hakkini hic kullanamiyordu: buton
    //      "3 hak" diye baslayip son hakta dozu atliyordu. Yani ilan edilen
    //      hak sayisi ile gercek hak sayisi UYUSMUYORDU (3 yazip 2 veriyordu).
    //
    // "Atlandi", doktora giden uyum raporuna yazilan KLINIK bir karardir ve
    // yalnizca kullanici acikca secerse yazilmalidir (atlama nedeni diyalogu
    // bunun icin var). Erteleme hakki bitince yapilacak dogru is: hicbir sey
    // yazmamak, alarmi acik tutmak ve kullaniciyi "Aldim" / "Atla" arasinda
    // secim yapmaya birakmak.
    if (!canSnooze) {
      log.warn('Erteleme hakki bitti — doz ATLANMADI, kullanici secmeli', {
        currentSnoozeCount,
        maxSnoozeCount,
      });
      return;
    }

    isSnoozingRef.current = true;
    log.debug('handleSnooze basladi', { currentSnoozeCount, remainingSnoozes });

    // Sesi aninda kes; bildirim iptali timeout'lu (askida kalirsa erteleme
    // planlamasi ve ekran kapanisi engellenmesin).
    stopAlarmAudio();
    await withTimeout(clearAlarmNotifications(), 'snooze.clearAlarmNotifications', 2500);

    dismissAlarm();

    if (medicine) {
      const testReminderTime: ReminderTime = {
        id: 'test-reminder',
        medicineId: medicine.id,
        time: format(new Date(), 'HH:mm'),
        isEnabled: true,
      };

      const reminderTimeToUse = currentReminderTime || testReminderTime;
      const snoozeId = generateId();
      const originalScheduledTime = resolveDoseTime();
      const newSnoozeCount = currentSnoozeCount + 1;

      try {
        const result = await scheduleSnoozeNotification({
          medicine,
          reminderTime: reminderTimeToUse,
          snoozeDuration,
          snoozeId,
          originalScheduledTime,
          snoozeCount: newSnoozeCount,
        });

        if (result) {
          createSnooze(
            medicine.id,
            reminderTimeToUse.id,
            originalScheduledTime,
            result.triggerTime,
            result.notificationId
          );
        }
      } catch (e) {
        log.error('scheduleSnoozeNotification hatasi', { error: e });
      }

      if (currentReminderTime && !isTestMode) {
        try {
          // ⚠️ v1.7.6 — son parametre `forceNextDay`. Bu doz AZ ONCE
          // cozumlendi; ANA hatirlatmanin sonraki calmasi tanim geregi YARIN.
          // Eskiden bayrak yoktu: dozu saatinden once alan kullanici ("Erken
          // Al" ile 18:00'de alinan 20:00 dozu) bugunun saati henuz gecmedigi
          // icin AYNI DOZUN alarmini AYNI AKSAM tekrar aliyordu.
          //
          // Ama gece yarisini gecen doz DUNE aittir (23:59 alarmi 00:02'de ertelendi):
          // yarina atlamak bu aksamin alarmini dusururdu.
          await scheduleMedicineNotification(
            medicine,
            currentReminderTime,
            settings,
            false,
            shouldForceNextDay(originalScheduledTime)
          );
        } catch (e) {
          log.debug('Alarm yeniden planlama hatasi', { error: e });
        }
      }
    }

    closeAlarmScreen();
  };

  // Timer tetiklendigi anda GUNCEL degerleri okumasi gerekiyor, ama bu
  // degerleri deps'e koymak sayaci her render'da SIFIRLARDI:
  //   - `handleSnooze` useCallback DEGIL (asagida, duz `async () => {}`) →
  //     her render yeni kimlik
  //   - `scheduledTime` route'ta yoksa her render yeniden uretilen bir
  //     varsayilan (yukarida `= new Date().toISOString()`)
  //   - `canSnooze` store'daki `snoozes`'dan turetiliyor → degisebilir
  // Deps'e eklemek 3 dakikalik geri sayimi surekli bastan baslatir ve
  // auto-snooze HIC tetiklenmez; eklememek ise v2.0.1'deki bayat closure
  // hatasini korur. Cozum "latest ref": sayac bir kez kurulur, tetiklendiginde
  // ref uzerinden guncel degerleri okur. (Ayni desen WheelDatePicker.tsx:85.)
  const autoSnoozeState = {
    canSnooze,
    handleSnooze,
    logMedicineMissed,
    stopAlarmAudio,
    clearAlarmNotifications,
    rearmNextOccurrence,
    closeAlarmScreen,
    reminderTimeId,
    scheduledTime,
    originalScheduledTime: routeOriginalScheduledTime,
    isSnoozeAlarm,
    reminderClockTime: currentReminderTime?.time,
    medicineId,
  };
  const autoSnoozeRef = useRef(autoSnoozeState);
  autoSnoozeRef.current = autoSnoozeState;

  // Klinik Güvenlik & Pil Koruma Kalkanı — Auto-Snooze (3 Dakika)
  // Kullanıcı 3 dakika boyunca telefona dokunmazsa alarm sonsuza dek çalarak
  // pili bitirmez; erteleme hakkı varsa otomatik erteler, hakkı bittiyse dozu
  // `missed` olarak KAYDEDİP kapanır.
  useEffect(() => {
    if (isTestMode) return;
    const AUTO_SNOOZE_TIMEOUT_MS = 180_000; // 3 dakika klinik çalma sınırı

    const autoSnoozeTimer = setTimeout(() => {
      if (isStoppedRef.current || isSnoozingRef.current) return;

      const {
        canSnooze: canSnoozeNow,
        handleSnooze: snooze,
        logMedicineMissed: logMissed,
        stopAlarmAudio: stopAudio,
        clearAlarmNotifications: clearNotifications,
        rearmNextOccurrence: rearm,
        closeAlarmScreen: closeScreen,
        reminderTimeId: rtId,
        scheduledTime: schedTime,
        originalScheduledTime: origSchedTime,
        isSnoozeAlarm: snoozeAlarm,
        reminderClockTime,
        medicineId: medId,
      } = autoSnoozeRef.current;

      log.info('Auto-snooze tetiklendi: 3 dakika boyunca kullanici tarafindan aksiyon alinmadi', {
        canSnooze: canSnoozeNow,
      });

      if (canSnoozeNow) {
        void snooze();
        return;
      }

      // ⚠️ Erteleme hakki bitti ve kullanici 3 dakikadir yanit vermedi.
      //
      // Iki invariant arasindaki gerilim ve cozumu:
      //   - v1.7.7 (yukarida, "SESSIZ ATLAMA KALDIRILDI"): `skipped`
      //     YALNIZCA kullanici acikca secerse yazilir; o doktora giden uyum
      //     raporuna giren KLINIK BIR KARARDIR. Bu yuzden burada
      //     `logMedicineSkipped` CAGRILMAZ.
      //   - v2.0.1: alarm sonsuza dek calip pili bitirmemeli.
      //
      // v2.0.1'in ilk hali bu iki kaygiyi "hicbir sey yazmadan kapat" ile
      // cozmeye calisiyordu; sonuc SESSIZ KACIRILAN DOZ oldu — yerel kayit
      // yok, bulut kaydi yok, bakici uyarisi yok. Ustelik sonradan da
      // onarilamiyordu: `markMissedReminders` yalnizca BUGUNU ve 60 dk grace
      // ile dolduruyor, uygulama ayni gun bir daha acilmazsa doz hic
      // kaydedilmiyordu (utils/missedReminders.ts).
      //
      // `missed` bir KARAR degil BIR SONUCTUR ("hasta bu dozu yanitlamadi")
      // ve bu kod tabaninda zaten otomatik yaziliyor. Boylece ne sahte bir
      // klinik karar uretilir, ne doz kayitsiz kaybolur, ne bakici karanlikta
      // kalir, ne de pil tuketilir.
      //
      // Zaman, Al/Atla yollariyla AYNI slot zamanidir (`resolveDoseLogTime`):
      // bu dal pratikte bir ERTELEME alarminda calisir ve route'taki
      // `scheduledTime` erteleme anidir (UTC-Z). Ham yazilirsa kayit dozun
      // slotuna (ornegin 08:00) degil 08:15'e duser: Ana ekran dozu "bekliyor"
      // gosterir, sonradan "Aldim" denirse ayni doz hem missed hem taken sayilir.
      const missedLogTime = resolveDoseLogTime({
        originalScheduledTime: origSchedTime,
        scheduledTime: schedTime,
        isSnooze: snoozeAlarm,
        reminderTime: reminderClockTime,
      });
      logMissed(rtId, missedLogTime, medId);

      stopAudio();
      // Temizlikten SONRA sonraki calmayi dogrula: yanitsiz kalan doz
      // hatirlatma zincirini KOPARMAMALI (eskiden kopariyordu — hasta bir
      // alarmi kacirdiktan sonra uygulamayi acana kadar hic alarm almiyordu).
      void withTimeout(clearNotifications(), 'autoSnooze.clearAlarmNotifications', 2500).then(() =>
        rearm()
      );
      // `dismissAlarm` yetmez: ekran ve kilit ekrani penceresi acik kalir, telefon uyumazdi.
      closeScreen();
    }, AUTO_SNOOZE_TIMEOUT_MS);

    return () => {
      clearTimeout(autoSnoozeTimer);
    };
    // Deps bilerek dar: tum degerler autoSnoozeRef uzerinden okunuyor (bkz.
    // yukaridaki gerekce), dolayisiyla sayac yalnizca test-modu kimligi
    // degistiginde yeniden kurulur ve geri sayim kesintiye ugramaz.
  }, [isTestMode]);

  const [missedDoseModalVisible, setMissedDoseModalVisible] = useState(false);

  const currentTime = format(new Date(), 'HH:mm');
  const currentDate = format(new Date(), 'dd MMMM yyyy', { locale: dateLocale });
  const instructionDisplayText = medicine
    ? getInstructionDisplay(medicine.instructions, language as 'tr' | 'en')
    : null;
  // v1.8.7: gorsel isaret metinden ayrildi (emoji -> ikon fontu).
  const instructionIconName = medicine ? getInstructionIcon(medicine.instructions) : null;

  // Kaçırılan Doz Klinik Değerlendirmesi
  const missedDoseEvaluation = useMemo(() => {
    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    let scheduledMinutes = currentMinutes;
    if (scheduledTime) {
      const schedDate = new Date(scheduledTime);
      if (!isNaN(schedDate.getTime())) {
        scheduledMinutes = schedDate.getHours() * 60 + schedDate.getMinutes();
      }
    }

    return evaluateMissedDoseAction({
      scheduledMinutesOfDay: scheduledMinutes,
      currentMinutesOfDay: currentMinutes,
      frequencyPerDay: medicine?.frequency || 1,
      medicineName: medicine?.name || 'İlacınız',
    });
  }, [scheduledTime, medicine]);

  return {
    navigation,
    medicine,
    isTestMode,
    t,
    language,
    currentTime,
    currentDate,
    instructionDisplayText,
    instructionIconName,
    pulseAnim,
    canSnooze,
    remainingSnoozes,
    snoozeDuration,
    skipModalVisible,
    setSkipModalVisible,
    handleCancelSkip,
    missedDoseModalVisible,
    setMissedDoseModalVisible,
    missedDoseEvaluation,
    handleTake,
    handleSkip,
    handleConfirmSkip,
    handleSnooze,
    stopAlarm,
  };
}
