/**
 * Uygulama kapalıyken bildirimdeki "Ertele" (index.ts arka plan işleyicisi).
 * Hak dozdan düşmeli; bitince bildirim geri gelmeli ve "işlendi" diye silinmemelidir.
 */
const mockStorage: Record<string, string> = {};
const mockCreateSnooze = jest.fn();
const mockEnsure = jest.fn((..._args: unknown[]) => Promise.resolve(0));
const mockState = {
  medicines: [{ id: 'm1' }],
  reminderTimes: [{ id: 'r1', medicineId: 'm1', time: '23:59' }],
  doseSnoozeCounts: {} as Record<string, number>,
  createSnooze: (...args: unknown[]) => mockCreateSnooze(...args),
};

jest.mock('react-native', () => ({
  AppRegistry: { registerComponent: jest.fn() },
  DeviceEventEmitter: { addListener: jest.fn() },
  NativeModules: {},
  Platform: { OS: 'android' },
}));
jest.mock('@notifee/react-native', () => ({
  __esModule: true,
  default: {
    onBackgroundEvent: jest.fn(),
    cancelNotification: jest.fn(() => Promise.resolve()),
    cancelDisplayedNotification: jest.fn(() => Promise.resolve()),
    getDisplayedNotifications: jest.fn(() => Promise.resolve([])),
    displayNotification: jest.fn((..._args: unknown[]) => Promise.resolve('x')),
    createTriggerNotification: jest.fn((..._args: unknown[]) => Promise.resolve('x')),
  },
  EventType: { DELIVERED: 3, PRESS: 1, ACTION_PRESS: 2, DISMISSED: 0 },
  TriggerType: { TIMESTAMP: 0 },
  AlarmType: { SET_ALARM_CLOCK: 4 },
  AndroidImportance: {},
  AndroidCategory: {},
  AndroidVisibility: {},
}));
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: (key: string) => Promise.resolve(mockStorage[key] ?? null),
    setItem: (key: string, value: string) => {
      mockStorage[key] = value;
      return Promise.resolve();
    },
  },
}));
jest.mock('@react-native-firebase/messaging', () => ({
  __esModule: true,
  default: () => ({ setBackgroundMessageHandler: jest.fn() }),
}));
jest.mock('../../../App', () => ({ __esModule: true, default: () => null }));
jest.mock('../../utils/bootHandler', () => ({ registerBootTask: jest.fn() }));
jest.mock('../../stores/medicineStore', () => ({
  useMedicineStore: { getState: () => mockState, persist: { hasHydrated: () => true } },
  whenNotificationWorkSettled: () => Promise.resolve(),
}));
jest.mock('../../utils/notifications/continuity', () => ({
  ensureUpcomingAlarms: (...args: unknown[]) => mockEnsure(...args),
  ensureUpcomingAlarmsFromStorage: jest.fn(),
}));
jest.mock('../../utils/alarmSoundManager', () => ({ stopAlarmSound: jest.fn() }));
jest.mock('../../utils/speech', () => ({ stopSpeaking: jest.fn() }));
jest.mock('../../utils/notifications/channels', () => ({ ALARM_CHANNEL_ID: 'alarm' }));
jest.mock('../../utils/notifications/wake', () => ({ wakeAndOpenApp: jest.fn() }));
jest.mock('../../utils/notifications/nativeAlarmActions', () => ({
  applyPendingNativeAlarmActions: jest.fn(),
}));
jest.mock('../../services/caregiverNotification', () => ({}));
jest.mock('../../services/caregiverWatchScheduler', () => ({}));

import notifee from '@notifee/react-native';
import { isAlarmHandled } from '../../../index';
import { buildHandledAlarmKey } from '../../domain/alarmDose';

const mockNotifee = notifee as unknown as Record<string, jest.Mock>;

const ring = {
  medicineId: 'm1',
  reminderTimeId: 'r1',
  scheduledTime: new Date(2026, 11, 25, 0, 7).toISOString(),
  isSnooze: 'true',
};

const pressSnooze = () =>
  mockNotifee.onBackgroundEvent.mock.calls[0][0]({
    type: 2,
    detail: {
      notification: { id: 'snooze-m1-r1-x', title: 'Deneme', body: '1 tablet', data: ring },
      pressAction: { id: 'snooze' },
    },
  });

describe('arka planda "Ertele"', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date(2026, 11, 25, 0, 8) });
    jest.spyOn(console, 'log').mockImplementation(() => undefined);
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    mockNotifee.displayNotification.mockClear();
    mockNotifee.createTriggerNotification.mockClear();
    mockCreateSnooze.mockClear();
    mockEnsure.mockClear();
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('hak bitince alarmı geri gösterir, "işlendi" saymaz ve sonraki günün alarmını kurar', async () => {
    mockState.doseSnoozeCounts = { 'r1|2026-12-24': 3 };
    await pressSnooze();

    expect(mockNotifee.createTriggerNotification).not.toHaveBeenCalled();
    expect(mockCreateSnooze).not.toHaveBeenCalled();
    expect(mockNotifee.displayNotification).toHaveBeenCalledTimes(1);
    expect(await isAlarmHandled(buildHandledAlarmKey(ring))).toBe(false);
    expect(mockEnsure.mock.invocationCallOrder[0]).toBeLessThan(
      mockNotifee.displayNotification.mock.invocationCallOrder[0]
    );
  });

  it('bildirim sayaç taşımasa da hak dozdan düşer', async () => {
    mockState.doseSnoozeCounts = { 'r1|2026-12-24': 1 };
    await pressSnooze();

    expect(mockNotifee.createTriggerNotification.mock.calls[0][0]).toMatchObject({
      data: { snoozeCount: '2', originalScheduledTime: '2026-12-24T23:59:00' },
    });
    expect(mockCreateSnooze.mock.calls[0][2]).toBe('2026-12-24T23:59:00');
    expect(await isAlarmHandled(buildHandledAlarmKey(ring))).toBe(true);
  });
});
