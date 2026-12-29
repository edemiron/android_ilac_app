/**
 * Uygulama kapalıyken bildirimdeki "Ertele" (index.ts arka plan işleyicisi).
 * Hak dozdan düşmeli; bitince bildirim geri gelmeli ve "işlendi" diye silinmemelidir.
 * Erteleme kullanıcının ayarlarıyla kurulur: Gece Modu'nda sessiz kalır ama yinelenir.
 */
const mockStorage: Record<string, string> = {};
const mockCreateSnooze = jest.fn();
const mockEnsure = jest.fn((..._args: unknown[]) => Promise.resolve(0));
const mockState = {
  medicines: [{ id: 'm1', name: 'Deneme', dosage: '1 tablet' }],
  reminderTimes: [{ id: 'r1', medicineId: 'm1', time: '23:59' }],
  doseSnoozeCounts: {} as Record<string, number>,
  settings: {} as Record<string, unknown>,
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
  AndroidVisibility: { PUBLIC: 1, PRIVATE: 0 },
  AndroidStyle: {},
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
jest.mock('../../utils/alarmSoundManager', () => ({
  ...jest.requireActual('../../utils/alarmSoundManager'),
  stopAlarmSound: jest.fn(),
}));
jest.mock('../../utils/speech', () => ({ stopSpeaking: jest.fn() }));
jest.mock('../../utils/notifications/wake', () => ({ wakeAndOpenApp: jest.fn() }));
jest.mock('../../utils/notifications/nativeAlarmActions', () => ({
  applyPendingNativeAlarmActions: jest.fn(),
}));
jest.mock('../../services/caregiverNotification', () => ({}));
jest.mock('../../services/caregiverWatchScheduler', () => ({}));

import notifee from '@notifee/react-native';
import { isAlarmHandled } from '../../../index';
import { buildHandledAlarmKey } from '../../domain/alarmDose';
import { createDefaultUserSettings } from '../../utils/defaultSettings';

const mockNotifee = notifee as unknown as Record<string, jest.Mock>;

const ring = {
  medicineId: 'm1',
  reminderTimeId: 'r1',
  scheduledTime: new Date(2026, 11, 25, 0, 7).toISOString(),
  isSnooze: 'true',
};

const notification = { id: 'snooze-m1-r1-x', title: 'Deneme', body: '1 tablet', data: ring };
const sendEvent = (type: number, detail: Record<string, unknown> = {}) =>
  mockNotifee.onBackgroundEvent.mock.calls[0][0]({ type, detail: { notification, ...detail } });
const pressSnooze = () => sendEvent(2, { pressAction: { id: 'snooze' } });
const created = () => mockNotifee.createTriggerNotification.mock.calls.map(([config]) => config);

const nightSettings = createDefaultUserSettings({
  quietHoursEnabled: true,
  quietHoursStart: '23:00',
  quietHoursEnd: '07:00',
  maxSnoozeCount: 3,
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
    mockNotifee.cancelNotification.mockClear();
    mockState.doseSnoozeCounts = {};
    mockState.settings = { ...createDefaultUserSettings() };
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

  it('erteleme kaydı bildirimle aynı kimliği taşır', async () => {
    await pressSnooze();
    const [snooze] = created();
    expect(mockCreateSnooze).toHaveBeenCalledWith(
      'm1',
      'r1',
      '2026-12-24T23:59:00',
      new Date(2026, 11, 25, 0, 13),
      snooze.id,
      snooze.data.snoozeId
    );
  });

  it("Gece Modu'nda tam ekran açmaz, yanıtlanana kadar yinelenir", async () => {
    mockState.settings = { ...nightSettings };
    await pressSnooze();

    const [snooze, ...repeats] = created();
    expect(snooze.data).toMatchObject({ fullScreenAlarm: 'false', quietHoursActive: 'true' });
    expect(snooze.android.fullScreenAction).toBeUndefined();
    expect(repeats.map(item => item.id)).toEqual([
      'repeat-m1-r1-snooze-1',
      'repeat-m1-r1-snooze-2',
      'repeat-m1-r1-snooze-3',
    ]);
  });

  it('ad gizliyken ertelenen bildirime ilaç adı ve dozu yazılmaz', async () => {
    mockState.settings = { ...nightSettings, hideMedicineNameInReminders: true };
    await pressSnooze();
    expect(created()).toHaveLength(4);
    expect(JSON.stringify(created())).not.toMatch(/Deneme|1 tablet/);
  });

  it('ilaç kayıtta bulunamasa da erteleme kurulur', async () => {
    const { medicines, reminderTimes } = mockState;
    mockState.medicines = [];
    mockState.reminderTimes = [];
    await pressSnooze();
    mockState.medicines = medicines;
    mockState.reminderTimes = reminderTimes;

    expect(created()).toHaveLength(1);
    expect(created()[0].title).toContain('Deneme');
  });

  it('erteleme bildirimi kaydırılarak kapatılınca bekleyen yinelemeler de iptal edilir', async () => {
    await sendEvent(0);
    expect(mockNotifee.cancelNotification.mock.calls.map(([id]) => id)).toEqual(
      expect.arrayContaining(['repeat-m1-r1-snooze-1', 'repeat-m1-r1-snooze-3'])
    );
  });
});
