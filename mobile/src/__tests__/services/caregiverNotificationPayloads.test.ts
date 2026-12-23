/**
 * Bakıcı, SOS ve uzaktan hatırlatma bildirimleri gerçekten ekrana gelir mi?
 *
 * Notifee geçersiz içeriği (örneğin 0 ile başlayan `vibrationPattern`) hata fırlatarak
 * reddeder, Android ise olmayan kanala gönderilen bildirimi göstermez. İkisi de cihazda
 * sessizce kayboluyordu, çünkü taklit edilen kitaplık her içeriği kabul ediyordu. Burada
 * kitaplığın KENDİ doğrulayıcıları çalışır.
 */

jest.mock('react-native', () => ({
  Platform: { OS: 'android', Version: 34 },
  AppRegistry: { registerComponent: jest.fn() },
  DeviceEventEmitter: { addListener: jest.fn() },
}));

jest.mock('@notifee/react-native', () => {
  const validator = (name: string) =>
    jest.requireActual(`@notifee/react-native/dist/validators/${name}`).default;
  const validateNotification = validator('validateNotification');
  const validateTrigger = validator('validateTrigger');
  const validateChannel = validator('validateAndroidChannel');
  return {
    __esModule: true,
    ...jest.requireActual('@notifee/react-native/dist/types/Notification'),
    ...jest.requireActual('@notifee/react-native/dist/types/NotificationAndroid'),
    ...jest.requireActual('@notifee/react-native/dist/types/Trigger'),
    default: {
      createChannel: jest.fn(async channel => validateChannel(channel).id),
      displayNotification: jest.fn(async notification => validateNotification(notification).id),
      createTriggerNotification: jest.fn(async (notification, trigger) => {
        validateTrigger(trigger);
        return validateNotification(notification).id;
      }),
      getTriggerNotificationIds: jest.fn(async () => []),
      onBackgroundEvent: jest.fn(),
    },
  };
});

jest.mock('@react-native-firebase/messaging', () => {
  const instance = { setBackgroundMessageHandler: jest.fn() };
  return { __esModule: true, default: () => instance };
});

jest.mock('../../config/firebase', () => ({ db: {}, auth: { currentUser: { uid: 'bakici' } } }));
jest.mock('../../services/caregiverService', () => ({
  fetchWatchablePatientIds: jest.fn(),
  getPatientsForCaregiver: jest.fn(),
  getPatientFullSchedule: jest.fn(),
}));
jest.mock('../../utils/alarmSoundManager', () => ({
  ALARM_SOUND_LIST: [],
  playAlarmSound: jest.fn().mockResolvedValue(undefined),
  stopAlarmSound: jest.fn(),
}));

// `index.ts` uygulamanın tamamını yükler; burada yalnız arka plan mesaj işleyicisi gerekli.
jest.mock('../../../App', () => () => null);
jest.mock('../../utils/bootHandler', () => ({ registerBootTask: jest.fn() }));
jest.mock('../../stores/medicineStore', () => ({
  useMedicineStore: { getState: () => ({ settings: {} }) },
}));
jest.mock('../../utils/notifications/continuity', () => ({}));
jest.mock('../../utils/speech', () => ({}));
jest.mock('../../utils/notifications/nativeAlarmActions', () => ({
  applyPendingNativeAlarmActions: jest.fn(),
}));
jest.mock('../../utils/notifications/wake', () => ({
  wakeAndOpenApp: jest.fn().mockResolvedValue(true),
}));

import notifee from '@notifee/react-native';
import messaging from '@react-native-firebase/messaging';
import { CAREGIVER_ACTION_CALL } from '../../services/caregiverNotification';
import { getPatientFullSchedule } from '../../services/caregiverService';
import {
  clearCurrentActiveAlert,
  triggerCaregiverLiveAlert,
} from '../../services/caregiverLiveAlertService';
import { syncCaregiverWatchSchedules } from '../../services/caregiverWatchScheduler';
import { triggerPatientRemoteReminder } from '../../services/patientRemoteReminderService';
import {
  CAREGIVER_ALERT_CHANNEL_ID,
  EMERGENCY_SOS_CHANNEL_ID,
  PATIENT_REMOTE_REMINDER_CHANNEL_ID,
} from '../../utils/notifications/channels';
import { wakeAndOpenApp } from '../../utils/notifications/wake';

const displayed = notifee.displayNotification as jest.Mock;
const scheduled = notifee.createTriggerNotification as jest.Mock;

/** Kitaplığın kabul edip gösterdiği bildirimlerin kanalları; reddedilen çağrı hata fırlatır. */
const shownChannels = async (calls: jest.Mock) => {
  await Promise.all(calls.mock.results.map(result => result.value));
  return calls.mock.calls.map(([notification]) => notification.android.channelId);
};

beforeEach(() => {
  jest.clearAllMocks();
  clearCurrentActiveAlert();
});

describe('bakıcının telefonunda kurulan ve gösterilen bildirimler', () => {
  it('"İlaç saati geldi" bildirimi kurulur', async () => {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    (getPatientFullSchedule as jest.Mock).mockResolvedValue({
      scheduleReadable: true,
      historyReadable: true,
      todayKey: tomorrow.toISOString().slice(0, 10),
      todayReminderTimes: [{ id: 'r1', medicineId: 'm1', time: '09:00' }],
      medicines: [{ id: 'm1', name: 'Aspirin', dosage: '1 tablet' }],
      logs: [],
    });

    await syncCaregiverWatchSchedules([{ id: 'p1', name: 'Ayşe' }] as never);

    expect(await shownChannels(scheduled)).toEqual([CAREGIVER_ALERT_CHANNEL_ID]);
  });

  it.each(['taken', 'skipped'] as const)('canlı doz bildirimi gösterilir: %s', async status => {
    await triggerCaregiverLiveAlert({
      patientId: 'p1',
      patientName: 'Ayşe',
      medicineName: 'Aspirin',
      status,
      scheduledTime: '09:00',
      timestamp: 1,
    });

    expect(await shownChannels(displayed)).toEqual([CAREGIVER_ALERT_CHANNEL_ID]);
  });

  it('canlı SOS, doz bildirimleri susturulsa da çalsın diye SOS kanalından gösterilir', async () => {
    await triggerCaregiverLiveAlert({
      alertId: 'a1',
      patientId: 'p1',
      patientName: 'Ayşe',
      medicineName: 'Yardım edin',
      status: 'sos',
      timestamp: 1,
    });

    expect(await shownChannels(displayed)).toEqual([EMERGENCY_SOS_CHANNEL_ID]);
  });
});

it('hastaya gönderilen uzaktan hatırlatma gösterilir', async () => {
  await triggerPatientRemoteReminder({
    caregiverName: 'Ali',
    medicineName: 'Aspirin',
    scheduledTime: '09:00',
  } as never);

  expect(await shownChannels(displayed)).toEqual([PATIENT_REMOTE_REMINDER_CHANNEL_ID]);
});

describe('uygulama kapalıyken gelen mesaj (index.ts)', () => {
  let onBackgroundMessage: (message: object) => Promise<void>;

  beforeAll(() => {
    require('../../../index');
    onBackgroundMessage = (messaging().setBackgroundMessageHandler as jest.Mock).mock.calls[0][0];
  });

  const sosData = { type: 'emergency_sos', alertId: 'a1', patientId: 'p1', patientName: 'Ayşe' };
  const shownActionIds = () =>
    displayed.mock.calls[0][0].android.actions.map(
      (action: { pressAction: { id: string } }) => action.pressAction.id
    );

  it('SOS: bildirim gösterilir, ekran uyanır, "Hastayı Ara" işleyicisi olan eyleme bağlanır', async () => {
    await onBackgroundMessage({
      notification: { title: 'ACİL DURUM', body: 'Yardım' },
      data: { ...sosData, patientPhone: '+905550000000' },
    });

    expect(await shownChannels(displayed)).toEqual([EMERGENCY_SOS_CHANNEL_ID]);
    expect(shownActionIds()).toContain(CAREGIVER_ACTION_CALL);
    expect(wakeAndOpenApp).toHaveBeenCalledTimes(1);
  });

  it('SOS: telefon numarası gelmediyse işe yaramayacak arama düğmesi konmaz', async () => {
    await onBackgroundMessage({ data: { ...sosData, patientPhone: '' } });

    expect(shownActionIds()).toEqual(['dismiss_alert']);
  });

  it("Android'in zaten gösterdiği doz bildirimi ikinci kez gösterilmez", async () => {
    await onBackgroundMessage({
      notification: { title: 'Ayşe ilacını aldı', body: 'Aspirin' },
      data: { type: 'caregiver_alert', patientId: 'p1', status: 'taken' },
    });

    expect(displayed).not.toHaveBeenCalled();
    expect(wakeAndOpenApp).not.toHaveBeenCalled();
  });
});
