import { AppRegistry, DeviceEventEmitter } from 'react-native';
import notifee, {
  EventType,
  Event,
  TriggerType,
  AlarmType,
  AndroidImportance,
  AndroidCategory,
  AndroidVisibility,
} from '@notifee/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import messaging from '@react-native-firebase/messaging';

import App from './App';
import { registerBootTask } from './src/utils/bootHandler';
import { useMedicineStore, whenNotificationWorkSettled } from './src/stores/medicineStore';
// Alarm zinciri: arka planda cozumlenen/kapatilan doz da bir SONRAKI calmayi
// kurdurmali (bkz. src/utils/notifications/continuity.ts).
import {
  ensureUpcomingAlarms,
  ensureUpcomingAlarmsFromStorage,
} from './src/utils/notifications/continuity';
import { stopAlarmSound } from './src/utils/alarmSoundManager';
import { stopSpeaking } from './src/utils/speech';
import { STORAGE_KEYS } from './src/constants';
// Kanal kimliklerinin tek kaynagi. ONEMLI: bu dosya notifee ARKA PLAN
// handler'ini kaydeder; eskiden `CHANNELS.ALARM` uzerinden eski `-v4` kanalina
// bildirim gonderiyordu (uygulama kapaliyken calan alarm yolu).
import {
  ALARM_CHANNEL_ID,
  CAREGIVER_ALERT_CHANNEL_ID,
  EMERGENCY_SOS_CHANNEL_ID,
  createNotificationChannels,
} from './src/utils/notifications/channels';
import { CAREGIVER_ALERT_VIBRATION, SOS_VIBRATION } from './src/utils/notifications/vibration';
import { wakeAndOpenApp } from './src/utils/notifications/wake';
import {
  CAREGIVER_ACTION_CALL,
  CAREGIVER_ACTION_TAKEN,
} from './src/services/caregiverNotification';
// Bildirim metninin TEK KAYNAGI. Bu dosya eskiden ilac adini BASLIKTAN
// ayristiriyordu; bkz. content.ts dosya basi.
import {
  buildSnoozeTitle,
  buildSnoozeBody,
  parseMedicineNameFromLegacyTitle,
} from './src/utils/notifications/content';
// "Bu doz bugun zaten alindi mi?" kararinin TEK KAYNAGI. Eskiden bu dosyada
// kendi kopyasi vardi ve `reminderTimeId || medicineId` OR'u yuzunden ilacin
// herhangi bir dozu kaydedilince o gunun DIGER dozlarinin alarmi da
// susturuluyordu (bkz. src/domain/doseLog.ts dosya basi).
import { isLogOnLocalDate } from './src/domain/doseLog';
import { buildHandledAlarmKey, resolveDoseLogTime } from './src/domain/alarmDose';
import { getDoseSnoozeCount } from './src/stores/helpers/snoozes';
import { hasRingingDoseBeenLogged, type AlarmNavigationData } from './src/utils/alarmNavigation';
import { applyPendingNativeAlarmActions } from './src/utils/notifications/nativeAlarmActions';
import {
  cancelWatchForTakenDose,
  resyncWatchesFromPush,
} from './src/services/caregiverWatchScheduler';

const appName = 'main';

registerBootTask();

// ============================================================
// FIREBASE CLOUD MESSAGING (FCM) BACKGROUND HANDLER
// Uygulama kapalıyken veya arka plandayken gelen push bildirimleri
// doğrudan Notifee ile sistem bildirim çubuğunda sesli/titreşimli açar.
// Acil Durum (SOS) çağrılarında yüksek öncelikli siren ve kilit ekranı uyarısı verir.
// ============================================================
messaging().setBackgroundMessageHandler(async remoteMessage => {
  console.log('[FCM Background] Mesaj alındı:', remoteMessage);
  // İçeriksiz "program değişti" mesajı: kurulu bildirimleri eşitler, ekranda gösterilmez.
  if (await resyncWatchesFromPush(remoteMessage.data)) return;
  // Hasta dozu aldıysa bu telefonda o doz için kurulu "İlaç saati geldi" bildirimi çalmasın.
  await cancelWatchForTakenDose(remoteMessage.data);
  try {
    const data = (remoteMessage.data as any) || {};
    const isEmergency =
      data?.type === 'emergency_sos' ||
      data?.type === 'EMERGENCY_SOS' ||
      data?.type === 'emergency';

    // Doz ve hatırlatma push'unu Android zaten gösterdi; aynısı ikinci kez çıkmasın.
    // SOS'ta kendi bildirimimiz de gerekir: "Hastayı Ara" düğmesi ve tam ekran onda.
    if (remoteMessage.notification && !isEmergency) return;

    const title =
      remoteMessage.notification?.title ||
      (data?.title as string) ||
      // v1.8.2: Emoji kaldirildi (bkz. utils/notifications/content.ts).
      (isEmergency ? 'ACİL DURUM ÇAĞRISI' : 'İlaç Hatırlatıcı');

    const patientName = (data?.patientName as string) || 'Hastanız';
    const body =
      remoteMessage.notification?.body ||
      (data?.body as string) ||
      (data?.message as string) ||
      (isEmergency ? `${patientName} acil durum butonuna basarak yardım talep etti!` : '');

    const channelId = isEmergency ? EMERGENCY_SOS_CHANNEL_ID : CAREGIVER_ALERT_CHANNEL_ID;

    const sound = isEmergency ? 'sound_urgent_alert' : 'default';

    if (isEmergency) await createNotificationChannels();

    const notificationId = isEmergency
      ? `sos_${data?.alertId || data?.id || 'alert'}`
      : `med_log_${data?.patientId || 'patient'}_${data?.scheduledTime || ''}_${data?.status || 'status'}`;

    const notificationTag = isEmergency
      ? `sos_${data?.alertId || data?.id || 'alert'}`
      : `caregiver_log_${data?.patientId || 'patient'}`;

    await notifee.displayNotification({
      id: notificationId,
      title,
      body,
      android: {
        channelId,
        importance: AndroidImportance.HIGH,
        sound,
        tag: notificationTag,
        vibrationPattern: isEmergency ? SOS_VIBRATION : CAREGIVER_ALERT_VIBRATION,
        pressAction: {
          id: 'default',
          launchActivity: 'default',
        },
        fullScreenAction: isEmergency
          ? {
              id: 'default',
              launchActivity: 'default',
              // Notifee tam ekran intent'ine bildirimi yalnız bu alan varsa ekler; yoksa native
              // taraf SOS'u tanıyamaz ve ekran kilidin arkasında kalır.
              mainComponent: 'main',
            }
          : undefined,
        category: isEmergency ? AndroidCategory.ALARM : AndroidCategory.REMINDER,
        visibility: AndroidVisibility.PUBLIC,
        // NOT: `bypassDnd` BILDIRIM seviyesinde yok — yalnizca KANAL
        // ozelligidir (notifee tipinde de yok, tsc bunu hata olarak
        // isaretliyordu). Ustelik manifest'te ACCESS_NOTIFICATION_POLICY
        // olmadigi icin Android bu istegi kanal seviyesinde de yok sayiyor.
        // Bkz. utils/notifications/channels.ts icindeki not.
        lights: isEmergency ? ['#FF0000', 300, 600] : undefined,
        autoCancel: true,
        actions: isEmergency
          ? [
              // Arka planda numara yalnız bu yükten okunur; yoksa düğme hiçbir şey yapamazdı.
              ...(data?.patientPhone
                ? [
                    {
                      // v1.8.2: Bildirim eylemlerinden emoji kaldirildi (bkz.
                      // utils/notifications/config.ts icindeki gerekce).
                      title: 'Hastayı Ara',
                      pressAction: { id: CAREGIVER_ACTION_CALL, launchActivity: 'default' },
                    },
                  ]
                : []),
              {
                title: 'Bildirimi Kapat',
                pressAction: {
                  id: 'dismiss_alert',
                },
              },
            ]
          : undefined,
      },
      data: {
        ...data,
        isEmergency: isEmergency ? 'true' : 'false',
      },
    });

    if (isEmergency) {
      try {
        await wakeAndOpenApp();
      } catch (_wakeErr) {
        // ignore
      }
    }
  } catch (e) {
    console.error('[FCM Background] Bildirim gösterme hatası:', e);
  }
});

// ============================================================
// HELPER: Çalan doz zaten alınmış/atlanmış mı?
// Karar `src/domain/doseLog.ts`, dozun günü `src/domain/alarmDose.ts` içinde.
// ============================================================
async function isRingingDoseAlreadyLogged(data: AlarmNavigationData): Promise<boolean> {
  if (!data.medicineId && !data.reminderTimeId) return false;
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.MEDICINE_STORAGE);
    if (!raw) return false;
    const persisted = JSON.parse(raw)?.state;
    return hasRingingDoseBeenLogged(
      {
        medicineLogs: persisted?.medicineLogs || [],
        getReminderTimesForMedicine: () => persisted?.reminderTimes || [],
      },
      data,
      new Date()
    );
  } catch (_e) {
    return false;
  }
}

// ============================================================
// HANDLED ALARMS SET
// Background'da aksiyon alınan alarm ID'leri burada tutulur.
// Uygulama açılınca foreground handler bu set'i kontrol eder.
// AsyncStorage'a da yazılır (uygulama cold start için).
// ============================================================
const handledAlarmsMemory = new Set<string>();

async function markAlarmHandled(alarmKey: string): Promise<void> {
  handledAlarmsMemory.add(alarmKey);
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.HANDLED_ALARMS);
    const arr: { key: string; ts: number }[] = raw ? JSON.parse(raw) : [];
    arr.push({ key: alarmKey, ts: Date.now() });
    // Son 20 kaydı tut
    const trimmed = arr.slice(-20);
    await AsyncStorage.setItem(STORAGE_KEYS.HANDLED_ALARMS, JSON.stringify(trimmed));
  } catch (_e) {
    /* ignore */
  }
}

export async function isAlarmHandled(alarmKey: string): Promise<boolean> {
  // Önce memory'den kontrol (hızlı)
  if (handledAlarmsMemory.has(alarmKey)) return true;
  // Sonra AsyncStorage (cold start)
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.HANDLED_ALARMS);
    if (!raw) return false;
    const arr: { key: string; ts: number }[] = JSON.parse(raw);
    // 5 dakika içinde handle edildiyse geçerli
    const found = arr.find(a => a.key === alarmKey && Date.now() - a.ts < 5 * 60 * 1000);
    if (found) {
      handledAlarmsMemory.add(alarmKey);
      return true;
    }
  } catch (_e) {
    /* ignore */
  }
  return false;
}

/** Calan bildirimin dozu kac kez ertelendi? */
async function getUsedSnoozeCount(ring: AlarmNavigationData): Promise<number> {
  await ensureStoreHydrated();
  const { reminderTimes, doseSnoozeCounts } = useMedicineStore.getState();
  const doseTime = resolveDoseLogTime({
    ...ring,
    reminderTime: reminderTimes?.find(item => item.id === ring.reminderTimeId)?.time,
  });
  return getDoseSnoozeCount(doseSnoozeCounts, ring.reminderTimeId, doseTime, ring.snoozeCount);
}

// ============================================================
// HELPER: Snooze ayarlarını AsyncStorage'dan oku
// ============================================================
async function getSnoozeSettings(): Promise<{ snoozeDuration: number; maxSnoozeCount: number }> {
  try {
    const stored = await AsyncStorage.getItem(STORAGE_KEYS.MEDICINE_STORAGE);
    if (stored) {
      const parsed = JSON.parse(stored);
      const sd = parsed?.state?.settings?.snoozeDuration;
      const mc = parsed?.state?.settings?.maxSnoozeCount;
      return {
        snoozeDuration: typeof sd === 'number' && sd > 0 ? sd : 5,
        maxSnoozeCount: typeof mc === 'number' && mc > 0 ? mc : 3,
      };
    }
  } catch (_e) {
    /* ignore */
  }
  return { snoozeDuration: 5, maxSnoozeCount: 3 };
}

// ============================================================
// HELPER: Bildirimi iptal et
// ============================================================
async function cancelAlarmCompletely(notification: any): Promise<void> {
  if (notification?.id) {
    try {
      await notifee.cancelNotification(notification.id);
    } catch (_e) {
      /* */
    }
    try {
      await notifee.cancelDisplayedNotification(notification.id);
    } catch (_e) {
      /* */
    }
  }
  const medId = notification?.data?.medicineId as string;
  const remId = notification?.data?.reminderTimeId as string;
  if (medId && remId) {
    const alarmId = `alarm-${medId}-${remId}`;
    try {
      await notifee.cancelNotification(alarmId);
    } catch (_e) {
      /* */
    }
    try {
      await notifee.cancelDisplayedNotification(alarmId);
    } catch (_e) {
      /* */
    }
  }

  try {
    const displayed = await notifee.getDisplayedNotifications();
    for (const d of displayed) {
      if (
        d.id === notification?.id ||
        (medId && d.notification?.data?.medicineId === medId) ||
        (medId && remId && d.id === `alarm-${medId}-${remId}`)
      ) {
        if (d.id) await notifee.cancelDisplayedNotification(d.id);
      }
    }
  } catch (_e) {
    /* ignore */
  }
}

// ============================================================
// HELPER: Store'un hydrate oldugundan emin ol
//
// Arka plan (headless) isleyicisi uygulama OLUYKEN de calisir; o anda Zustand
// store'u AsyncStorage'dan henuz yuklenmemis olabilir. Bos store uzerinde
// `logMedicineTaken` cagirmak ilaci bulamaz, ustune persist bos durumu diske
// yazabilir. Bu yuzden store'a dokunmadan ONCE hydrate beklenir.
// ============================================================
async function ensureStoreHydrated(): Promise<void> {
  try {
    const persistApi = (
      useMedicineStore as unknown as {
        persist?: { hasHydrated?: () => boolean; rehydrate?: () => Promise<void> | void };
      }
    ).persist;
    if (!persistApi?.hasHydrated || persistApi.hasHydrated()) return;
    await persistApi.rehydrate?.();
  } catch (_e) {
    /* ignore — asagidaki yollar AsyncStorage'a geri duser */
  }
}

// ============================================================
// HELPER: Doz kaydi GERCEKTEN yazildi mi?
//
// Bildirim dugmesi alarmi susturup bildirimi kapatiyor; kayit yazilamazsa
// kullanici "aldim" dedigini saniyor, uygulama dozu bekliyor gosteriyor.
// Bu durum sessiz kalmamali.
// ============================================================
function reportIfDoseNotRecorded(
  status: 'taken' | 'skipped',
  reminderTimeId: string,
  logTime: string
): void {
  try {
    const state = useMedicineStore.getState();
    const recorded = (state.medicineLogs || []).some(
      entry =>
        entry.reminderTimeId === reminderTimeId &&
        entry.status === status &&
        isLogOnLocalDate(entry, logTime.slice(0, 10))
    );
    if (!recorded) {
      console.error(
        `[BG] DOZ KAYDI YAZILMADI (${status}): ilac=${state.medicines?.length ?? 0} ` +
          `hatirlatma=${state.reminderTimes?.length ?? 0} log=${state.medicineLogs?.length ?? 0} ` +
          `hatirlatmaBulundu=${(state.reminderTimes || []).some(rt => rt.id === reminderTimeId)}`
      );
    }
  } catch (e) {
    console.error('[BG] doz kaydi dogrulanamadi:', e);
  }
}

// ============================================================
// HELPER: Alarm zincirini surdur
//
// Ana alarm TEK ATIMLIK. Arka planda bir doz cozumlendiginde ya da bildirimi
// kapatildiginda bir SONRAKI calmanin kurulu oldugu burada garanti edilir.
// Eskiden bu yollar yeniden kurmuyordu: dozlarini hep bildirimden yanitlayan
// hasta ertesi gun alarm almiyordu.
//
// Once store'un kendi iptal/kurulum zinciri beklenir (gec gelen bir iptal
// yeni alarmi dusurmesin), sonra eksik kalan tamamlanir.
// ============================================================
async function continueAlarmChain(reason: string): Promise<void> {
  try {
    await whenNotificationWorkSettled();
    const state = useMedicineStore.getState();
    if (state?.medicines?.length) {
      await ensureUpcomingAlarms(state, reason);
    } else {
      await ensureUpcomingAlarmsFromStorage(reason);
    }
  } catch (e) {
    console.error('[BG] Alarm zinciri surdurulemedi:', e);
  }
}

// ============================================================
// BACKGROUND EVENT HANDLER
// Uygulama kapalıyken/arka plandayken çalışır.
// ============================================================
notifee.onBackgroundEvent(async ({ type, detail }: Event) => {
  const { notification, pressAction } = detail;

  console.log('[BG] Event:', EventType[type], notification?.id, pressAction?.id);

  // DELIVERED — Bildirim teslim edildi
  if (type === EventType.DELIVERED) {
    console.log(
      '[BG] DELIVERED:',
      notification?.id,
      'fullScreen:',
      notification?.data?.fullScreenAlarm
    );
    if (notification?.data?.fullScreenAlarm === 'true') {
      const isTest =
        notification.data?.isTestAlarm === 'true' ||
        notification.data?.medicineId === 'test-medicine';
      const key = buildHandledAlarmKey(notification.data ?? {});
      const handled = !isTest && (await isAlarmHandled(key));
      if (handled) {
        console.log('[BG] SKIP: Alarm already handled:', key);
        if (notification.id) {
          try {
            await notifee.cancelDisplayedNotification(notification.id);
          } catch (_e) {
            /* */
          }
        }
        return;
      }

      // KADEME 1: Bugün bu doz zaten alınmış/atlanmışsa ekranı uyandırma
      const medId = notification.data?.medicineId as string;
      const remId = notification.data?.reminderTimeId as string;
      const alreadyLogged =
        !isTest &&
        (await isRingingDoseAlreadyLogged(notification.data as unknown as AlarmNavigationData));
      if (alreadyLogged) {
        console.log('[BG] SKIP: Medicine dose already logged for today:', medId, remId);
        if (notification.id) {
          try {
            await notifee.cancelDisplayedNotification(notification.id);
            await notifee.cancelNotification(notification.id);
          } catch (_e) {
            /* */
          }
        }
        return;
      }
      // pending-alarm AsyncStorage'a yaz
      try {
        const pendingData = {
          medicineId: notification.data?.medicineId as string,
          reminderTimeId: notification.data?.reminderTimeId as string,
          scheduledTime: (notification.data?.scheduledTime as string) || new Date().toISOString(),
          originalScheduledTime: notification.data?.originalScheduledTime as string | undefined,
          isSnooze: notification.data?.isSnooze as string | undefined,
          snoozeId: notification.data?.snoozeId as string | undefined,
          snoozeCount: notification.data?.snoozeCount as string | undefined,
          ts: Date.now(),
        };
        await AsyncStorage.setItem(STORAGE_KEYS.PENDING_ALARM, JSON.stringify(pendingData));
        console.log(
          '[BG] pending-alarm SAVED:',
          pendingData.medicineId,
          'snoozeCount:',
          pendingData.snoozeCount
        );
      } catch (_e) {
        console.log('[BG] pending-alarm SAVE FAILED');
      }
      // Native modül ile ekranı aç
      try {
        const { NativeModules } = require('react-native');
        const { AlarmModule } = NativeModules;
        if (AlarmModule) {
          await AlarmModule.wakeAndOpenApp({
            medicineId: notification.data?.medicineId as string,
            reminderTimeId: notification.data?.reminderTimeId as string,
            scheduledTime: (notification.data?.scheduledTime as string) || new Date().toISOString(),
            isSnooze: (notification.data?.isSnooze as string) || '',
            snoozeId: (notification.data?.snoozeId as string) || '',
          });
          console.log('[BG] wakeAndOpenApp OK');
        } else {
          const { Linking } = require('react-native');
          await Linking.openURL('ilachatirlatici://alarm');
          console.log('[BG] deeplink fallback OK');
        }
      } catch (_e) {
        console.log('[BG] wake FAILED, relying on fullScreenAction');
      }
    }
    return;
  }

  // PRESS — Kullanıcı bildirime tıkladı, uygulama açılacak
  if (type === EventType.PRESS) {
    return;
  }

  // DISMISSED — Kullanıcı bildirimi kaydırarak kapattı
  if (type === EventType.DISMISSED && notification) {
    const key = buildHandledAlarmKey(notification.data ?? {});
    await markAlarmHandled(key);
    await cancelAlarmCompletely(notification);
    // Kaydirilarak kapatilan alarm zinciri KOPARMAMALI. (`cancelAlarmCompletely`
    // ayrica `alarm-<ilac>-<hatirlatma>` kimligini de iptal ediyor; erteleme
    // bildirimi kaydirildiginda bu, ana alarmin YARINKI tetikleyicisini de
    // dusuruyordu.)
    await continueAlarmChain('bg-dismissed');
    return;
  }

  // ACTION_PRESS — Bildirim butonuna basıldı
  if (type === EventType.ACTION_PRESS && pressAction && notification) {
    const actionId = pressAction.id;
    const data = notification.data;
    const medicineId = data?.medicineId as string;
    const reminderTimeId = data?.reminderTimeId as string;
    const key = buildHandledAlarmKey(data ?? {});

    console.log('[BG] ACTION:', actionId, 'med:', medicineId, 'rem:', reminderTimeId, 'key:', key);
    // Production'da da gorunur iz (kimlik/isim YOK): hangi yolun calistigi
    // sahada ayirt edilebilsin.
    console.warn(`[BG] bildirim aksiyonu: ${actionId}`);

    // Erteleme hakki bittiyse alarm asagida geri gosterilir: "islendi" isareti konursa geri
    // gosterilen bildirim teslim edilir edilmez silinir ve doz sessizce kaybolur.
    const usedSnoozeCount =
      actionId === 'snooze' ? await getUsedSnoozeCount(data as unknown as AlarmNavigationData) : 0;
    const snoozeSettings = actionId === 'snooze' ? await getSnoozeSettings() : null;
    const isSnoozeLimitReached =
      !!snoozeSettings && usedSnoozeCount >= snoozeSettings.maxSnoozeCount;

    // 1. Flag set et — foreground'da tekrar tetiklenmesin
    if (!isSnoozeLimitReached) await markAlarmHandled(key);

    // 2. Bildirimi tamamen iptal et
    await cancelAlarmCompletely(notification);

    // 3. Ses/titreşim durdur
    try {
      stopAlarmSound();
    } catch (_e) {
      /* */
    }
    try {
      stopSpeaking();
    } catch (_e) {
      /* */
    }

    await ensureStoreHydrated();

    // Kayıt, ertelemenin çaldığı ana değil dozun kendi gününe ve saatine yazılır.
    const logTime = resolveDoseLogTime({
      ...data,
      reminderTime: useMedicineStore
        .getState()
        .reminderTimes?.find(item => item.id === reminderTimeId)?.time,
    });

    if (actionId === 'take' || actionId === 'taken') {
      console.log('[BG] İlaç alındı:', medicineId);
      try {
        useMedicineStore.getState().logMedicineTaken(reminderTimeId, logTime, medicineId);
      } catch (e) {
        // Sessizce yutulmaz: bildirimden "Aldim" denen doz kaydedilemediyse
        // bunun logcat'te gorunmesi gerekir.
        console.error('[BG] logMedicineTaken hata verdi:', e);
      }
      reportIfDoseNotRecorded('taken', reminderTimeId, logTime);
    } else if (actionId === 'skip') {
      console.log('[BG] İlaç atlandı:', medicineId);
      try {
        useMedicineStore.getState().logMedicineSkipped(reminderTimeId, logTime, medicineId);
      } catch (_e) {
        /* ignore */
      }
    } else if (actionId === 'snooze') {
      console.log('[BG] Erteleniyor:', medicineId);
      try {
        const { snoozeDuration, maxSnoozeCount } = snoozeSettings ?? (await getSnoozeSettings());
        const snoozeCount = usedSnoozeCount + 1;

        // ⚠️ v1.7.7 — SESSIZ ATLAMA KALDIRILDI. N HAK = N ERTELEME.
        // ════════════════════════════════════════════════════════════════
        // Eskiden burada `snoozeCount >= maxSnoozeCount` vardi ve limit
        // dolunca ARKA PLANDA sessizce `logMedicineSkipped` yaziyordu. Iki
        // ayri hata:
        //
        //   1. Sinir yanlisti. `snoozeCount` yukarida ZATEN +1 edilmis; yani
        //      `maxSnoozeCount = 3` iken UCUNCU erteleme (`snoozeCount = 3`)
        //      `3 >= 3` ile atlamaya donusuyordu. Kullanici bildirimden
        //      "Ertele"ye basiyor, uygulama dozu "atlandi" yaziyordu.
        //   2. Sessizdi. Ekran yok, bildirim yok, geri bildirim yok —
        //      kullanici erteledigini saniyor, doktora giden uyum raporunda
        //      "atlandi" goruyor.
        //
        // "Atlandi" KLINIK bir karardir; yalnizca kullanici acikca secerse
        // yazilir. Hak bitince yapilacak dogru is: alarmi GERI GOSTERMEK ve
        // karari kullaniciya birakmak.
        if (isSnoozeLimitReached) {
          console.log('[BG] Erteleme hakki bitti, alarm geri gosteriliyor:', medicineId);
          // Zincir ONCE: `cancelAlarmCompletely` sonraki gunun tetikleyicisini de iptal etti ve
          // yeniden kurmak ayni kimlikli, ekrandaki bildirimi siler.
          await continueAlarmChain('bg-snooze-limit');
          try {
            await notifee.displayNotification({
              id: notification.id,
              title: notification.title,
              subtitle: notification.subtitle,
              body: notification.body,
              android: {
                ...(notification.android || {}),
                channelId: ALARM_CHANNEL_ID,
              },
              data: {
                ...(data || {}),
                snoozeCount: String(maxSnoozeCount),
                snoozeLimitReached: 'true',
              },
            });
          } catch (e) {
            console.error('[BG] Alarm geri gosterilemedi:', e);
          }
          return;
        }

        const triggerTime = new Date(Date.now() + snoozeDuration * 60 * 1000);
        const snoozeId = `bg-${Date.now()}`;
        const notifId = `snooze-${snoozeId}`;
        const timeStr = triggerTime.toLocaleTimeString('tr-TR', {
          hour: '2-digit',
          minute: '2-digit',
        });
        // v1.8.2: Ad artik bildirimin `data`sindan geliyor. Eskiden BASLIKTAN
        // ayristiriliyordu (`title.replace('💊 ', '')...`) — yani baslik
        // bicimi, planlayici ile bu arka plan isleyicisi arasinda yazili
        // olmayan bir sozlesmeydi. Ustelik regex yalnizca "(Ertelendi...)"
        // ekini siliyordu; "(500mg)" dozu ADIN ICINDE kaliyordu, ertelenen
        // bildirimde "Parol (500mg) (Ertelendi)" gorunuyordu.
        // Baslik ayristirma yalnizca GUNCELLEME ONCESINDEN kalan, hala
        // ekranda duran bildirimler icin yedek olarak duruyor.
        const medicineName =
          (typeof data?.medicineName === 'string' && data.medicineName.trim()) ||
          parseMedicineNameFromLegacyTitle(notification.title);

        await notifee.createTriggerNotification(
          {
            id: notifId,
            title: buildSnoozeTitle(medicineName, snoozeCount),
            subtitle: timeStr,
            body: buildSnoozeBody(notification.body, timeStr),
            android: {
              ...(notification.android || {}),
              channelId: ALARM_CHANNEL_ID,
            },
            data: {
              medicineId,
              reminderTimeId,
              scheduledTime: triggerTime.toISOString(),
              originalScheduledTime: logTime,
              isSnooze: 'true',
              snoozeId,
              snoozeCount: String(snoozeCount),
              fullScreenAlarm: 'true',
            },
          },
          {
            type: TriggerType.TIMESTAMP,
            timestamp: triggerTime.getTime(),
            alarmManager: { allowWhileIdle: true, type: AlarmType.SET_ALARM_CLOCK },
          }
        );

        // Store'a kaydet
        try {
          useMedicineStore
            .getState()
            .createSnooze(medicineId, reminderTimeId, logTime, triggerTime, notifId);
        } catch (_e) {
          /* ignore */
        }

        console.log('[BG] Snooze planlandı:', notifId, triggerTime.toISOString());
      } catch (e) {
        console.error('[BG] Snooze hatası:', e);
      }
    } else if (actionId === CAREGIVER_ACTION_TAKEN || actionId === CAREGIVER_ACTION_CALL) {
      try {
        const { handleCaregiverBackgroundAction } =
          await import('./src/services/caregiverEventHandler');
        await handleCaregiverBackgroundAction(actionId, data);
      } catch (cgErr) {
        console.error('[BG] Caregiver action handling error:', cgErr);
      }
    }
    // 'stop' veya diğer aksiyonlar — zaten cancelAlarmCompletely ile iptal edildi

    // Hangi aksiyon olursa olsun: yukaridaki `cancelAlarmCompletely` ana
    // alarmin tetikleyicisini de iptal etti. Sonraki calmayi kur / dogrula.
    await continueAlarmChain(`bg-action:${actionId}`);
  }
});

// ============================================================
// NATIVE BILDIRIM DUGMELERI ([İlacı Aldım])
// Dozu native taraf degil JS kaydeder; gerekce:
// src/utils/notifications/nativeAlarmActions.ts
// ============================================================
DeviceEventEmitter.addListener('OnAlarmAction', () => {
  void applyPendingNativeAlarmActions('event');
});
// JS oluyken basilan dugmeler: surec ayaga kalkar kalkmaz islenir.
void applyPendingNativeAlarmActions('startup');

// ============================================================
AppRegistry.registerComponent(appName, () => App);
