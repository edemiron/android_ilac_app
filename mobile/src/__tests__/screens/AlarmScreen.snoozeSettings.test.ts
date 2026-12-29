/**
 * Alarm ekranından ertelenen doz kullanıcının ayarlarıyla kurulur. Planlayıcı burada GERÇEKTİR:
 * ayar geçirilmezse varsayılana düşer ve gizlenen ilaç adı bildirime yazılır.
 */
import { act, renderHook } from '@testing-library/react-native';

const mockNativeAlarm = jest.fn((..._args: unknown[]) => Promise.resolve(true));
const mockSettings: { current: Record<string, unknown> } = { current: {} };
const mockCreateSnooze = jest.fn();

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('react-native', () => ({
  AppState: { currentState: 'active', addEventListener: () => ({ remove: () => undefined }) },
  DeviceEventEmitter: { addListener: () => ({ remove: () => undefined }) },
  Vibration: { vibrate: jest.fn(), cancel: jest.fn() },
  Animated: { Value: jest.fn(() => ({ setValue: jest.fn() })) },
  NativeModules: {
    AlarmModule: {
      scheduleNativeAlarm: jest.fn(() => Promise.resolve(true)),
      scheduleNativeAlarmWithDetails: (...args: unknown[]) => mockNativeAlarm(...args),
      cancelNativeAlarm: jest.fn(() => Promise.resolve(true)),
      cancelAlarmNotification: jest.fn(() => Promise.resolve(true)),
    },
  },
  Platform: { OS: 'android' },
  StyleSheet: { create: <T>(s: T): T => s, flatten: <T>(s: T): T => s },
}));
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ dispatch: jest.fn(), reset: jest.fn(), canGoBack: () => false }),
  useRoute: () => ({ params: { medicineId: 'm1', reminderTimeId: 'r1' } }),
  CommonActions: { reset: (state: unknown) => ({ type: 'RESET', payload: state }) },
}));
jest.mock('@notifee/react-native', () => ({
  __esModule: true,
  default: {
    onForegroundEvent: jest.fn(() => () => undefined),
    createTriggerNotification: jest.fn(() => Promise.resolve('notification-id')),
    createChannel: jest.fn(() => Promise.resolve('channel-id')),
    cancelNotification: jest.fn(() => Promise.resolve()),
    cancelDisplayedNotification: jest.fn(() => Promise.resolve()),
    getTriggerNotificationIds: jest.fn(() => Promise.resolve([])),
    getTriggerNotifications: jest.fn(() => Promise.resolve([])),
    getDisplayedNotifications: jest.fn(() => Promise.resolve([])),
  },
  EventType: { ACTION_PRESS: 2, DISMISSED: 0 },
  TriggerType: { TIMESTAMP: 0 },
  AlarmType: { SET_ALARM_CLOCK: 4 },
  AndroidImportance: { HIGH: 4 },
  AndroidVisibility: { PUBLIC: 1, PRIVATE: 0 },
  AndroidCategory: { ALARM: 4, REMINDER: 5 },
  AndroidStyle: { BIGTEXT: 1 },
}));
jest.mock('react-native-haptic-feedback', () => ({
  __esModule: true,
  default: { trigger: jest.fn() },
}));
jest.mock('../../contexts/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key, language: 'tr' }),
}));
jest.mock('../../hooks/useReduceMotion', () => ({ useReduceMotion: () => true }));
jest.mock('../../stores/medicineStore', () => {
  const medicine = { id: 'm1', name: 'Gizlenecekilac', dosage: '777mg', isActive: true };
  const state = {
    medicines: [medicine],
    reminderTimes: [{ id: 'r1', medicineId: 'm1', time: '22:50', isEnabled: true }],
    getMedicineById: () => medicine,
    getReminderTimesForMedicine: () => state.reminderTimes,
    dismissAlarm: jest.fn(),
    createSnooze: (...args: unknown[]) => mockCreateSnooze(...args),
    medicineLogs: [],
    snoozes: [],
    doseSnoozeCounts: {},
    get settings() {
      return mockSettings.current;
    },
  };
  return {
    useMedicineStore: Object.assign(() => state, { getState: () => state }),
    whenNotificationWorkSettled: () => Promise.resolve(),
  };
});
jest.mock('../../utils/alarmSoundManager', () => ({
  ...jest.requireActual('../../utils/alarmSoundManager'),
  playAlarmSound: jest.fn(),
  stopAlarmSound: jest.fn(() => Promise.resolve()),
  duckAlarmSound: jest.fn(),
  unduckAlarmSound: jest.fn(),
}));
jest.mock('../../utils/logger', () => ({
  createScopedLogger: () => ({
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  }),
}));
jest.mock('../../utils/advancedSpeech', () => ({
  stopAdvancedSpeaking: jest.fn(() => Promise.resolve()),
  speakAlarmNotification: jest.fn(() => Promise.resolve()),
}));

import notifee from '@notifee/react-native';
import { useAlarmController } from '../../screens/AlarmScreen/hooks/useAlarmController';
import { createDefaultUserSettings } from '../../utils/defaultSettings';
import { ALARM_FSI_CHANNEL_ID, getReminderChannelId } from '../../utils/notifications/channels';
import type { UserSettings } from '../../types';

/** 22:50 dozunu 22:52'de 10 dakika erteler; kurulan bildirimi, yinelemelerini ve native çağrısını döner. */
async function snoozeWith(overrides: Partial<UserSettings>) {
  mockSettings.current = {
    ...createDefaultUserSettings({ snoozeDuration: 10, ...overrides }),
  } as Record<string, unknown>;
  const view = renderHook(() => useAlarmController());
  await act(async () => {
    const done = view.result.current.handleSnooze();
    await jest.advanceTimersByTimeAsync(3_000);
    await done;
  });
  view.unmount();

  const snoozes = (notifee.createTriggerNotification as jest.Mock).mock.calls
    .map(([config]) => config)
    .filter(config => config.data?.isSnooze === 'true');
  const [notification, ...repeats] = snoozes;
  expect(notification).toBeDefined();
  expect(repeats.every(item => item.data.isNightRepeat === 'true')).toBe(true);
  return {
    notification,
    repeats,
    nativeCalls: mockNativeAlarm.mock.calls.filter(args => args.includes('snooze')),
  };
}

describe('AlarmScreen — erteleme kullanıcının ayarlarıyla kurulur', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date(2026, 11, 25, 22, 52) });
    jest.clearAllMocks();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('ad gizliyken bildirime ve native alarma ilaç adı ile dozu yazılmaz', async () => {
    const { notification, repeats, nativeCalls } = await snoozeWith({
      hideMedicineNameInReminders: true,
    });

    expect(repeats).toEqual([]);
    expect(nativeCalls).toHaveLength(1);
    expect(JSON.stringify([notification, nativeCalls])).not.toMatch(/Gizlenecekilac|777mg/);
    expect(notification.android.visibility).toBe(0);
  });

  it('ad gizli değilken ilaç adı görünür', async () => {
    const { notification } = await snoozeWith({ hideMedicineNameInReminders: false });

    expect(notification.title).toContain('Gizlenecekilac');
    expect(notification.android.visibility).toBe(1);
  });

  it('tam ekran alarm kapalıysa native alarm kurulmaz, seçilen melodinin kanalı kullanılır', async () => {
    const { notification, nativeCalls } = await snoozeWith({
      fullScreenAlarmEnabled: false,
      alarmSound: 'gentle',
    });

    expect(nativeCalls).toHaveLength(0);
    expect(notification.android.fullScreenAction).toBeUndefined();
    expect(notification.android.channelId).toBe(getReminderChannelId('gentle', true));
  });

  // 22:52 + 10 dk = 23:02: erteleme Gece Modu'na düşer. Kanalın melodisi tek seferdir; doz tek kısa
  // sesle kaçmasın diye bildirim yinelenir.
  it('Gece Modu içinde çalacak erteleme tam ekran açmaz ama sesli çalar ve yinelenir', async () => {
    const { notification, repeats, nativeCalls } = await snoozeWith({
      quietHoursEnabled: true,
      quietHoursStart: '23:00',
      quietHoursEnd: '07:00',
    });

    expect(nativeCalls).toHaveLength(0);
    expect(notification.android.fullScreenAction).toBeUndefined();
    expect(notification.android.channelId).not.toBe(ALARM_FSI_CHANNEL_ID);
    expect(notification.android.sound).toEqual(expect.any(String));
    expect(repeats).toHaveLength(3);
  });

  it('erteleme kaydı bildirimle aynı kimliği taşır', async () => {
    const { notification } = await snoozeWith({});
    expect(mockCreateSnooze).toHaveBeenCalledTimes(1);
    expect(mockCreateSnooze.mock.calls[0].slice(4)).toEqual([
      notification.id,
      notification.data.snoozeId,
    ]);
  });
});
