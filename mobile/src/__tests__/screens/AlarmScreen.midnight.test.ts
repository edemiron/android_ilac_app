/**
 * Gece yarısını geçen alarm ekranı: 23:59 dozu 00:02'de hâlâ ekrandayken "bugün" dozun günü
 * değildir. Dünkü kayıt ekranı kapatmalı, bugünkü kapatmamalı; erteleme bu akşamın alarmını
 * atlatmamalıdır.
 */
import { act, renderHook } from '@testing-library/react-native';

const mockSchedule = jest.fn((..._args: unknown[]) => Promise.resolve('alarm-m1-r1'));
const mockDispatch = jest.fn();
const mockRoute: { params: Record<string, unknown> } = { params: {} };
const mockLogs: unknown[] = [];

jest.mock('react-native', () => ({
  AppState: { currentState: 'active', addEventListener: () => ({ remove: () => undefined }) },
  DeviceEventEmitter: { addListener: () => ({ remove: () => undefined }) },
  Vibration: { vibrate: jest.fn(), cancel: jest.fn() },
  Animated: { Value: jest.fn(() => ({ setValue: jest.fn() })) },
  NativeModules: {},
  Platform: { OS: 'android' },
  StyleSheet: { create: <T>(s: T): T => s, flatten: <T>(s: T): T => s },
}));
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ dispatch: mockDispatch, reset: jest.fn(), canGoBack: () => false }),
  useRoute: () => mockRoute,
  CommonActions: { reset: (state: unknown) => ({ type: 'RESET', payload: state }) },
}));
jest.mock('@notifee/react-native', () => ({
  __esModule: true,
  default: {
    onForegroundEvent: jest.fn(() => () => undefined),
    cancelDisplayedNotification: jest.fn(() => Promise.resolve()),
    cancelNotification: jest.fn(() => Promise.resolve()),
  },
  EventType: { ACTION_PRESS: 2, DISMISSED: 0 },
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
  const medicine = { id: 'm1', name: 'Deneme', dosage: '1 tablet' };
  const state = {
    getMedicineById: () => medicine,
    getReminderTimesForMedicine: () => [{ id: 'r1', medicineId: 'm1', time: '23:59' }],
    dismissAlarm: jest.fn(),
    createSnooze: jest.fn(),
    get medicineLogs() {
      return mockLogs;
    },
    snoozes: [],
    settings: { vibrationEnabled: true, ttsEnabled: false },
  };
  return {
    useMedicineStore: Object.assign(() => state, { getState: () => state }),
    whenNotificationWorkSettled: () => Promise.resolve(),
  };
});
jest.mock('../../utils/alarmSoundManager', () => ({
  playAlarmSound: jest.fn(),
  stopAlarmSound: jest.fn(() => Promise.resolve()),
  duckAlarmSound: jest.fn(),
  unduckAlarmSound: jest.fn(),
}));
jest.mock('../../utils/advancedSpeech', () => ({
  stopAdvancedSpeaking: jest.fn(() => Promise.resolve()),
  speakAlarmNotification: jest.fn(() => Promise.resolve()),
}));
jest.mock('../../utils/notifications', () => ({
  scheduleSnoozeNotification: jest.fn(() => Promise.resolve(null)),
  scheduleMedicineNotification: (...args: unknown[]) => mockSchedule(...args),
  dismissNotification: jest.fn(() => Promise.resolve()),
  cancelMedicineNotifications: jest.fn(),
}));
jest.mock('../../utils/notifications/schedule', () => ({}));
jest.mock('../../utils/notifications/nativeAlarm', () => ({
  ALARM_KIND_MAIN: 'main',
  ALARM_KIND_SNOOZE: 'snooze',
  cancelNativeAlarmNotification: jest.fn(() => Promise.resolve(true)),
  cancelNativeAlarmResources: jest.fn(() => Promise.resolve()),
  ensureSafeAlarmVolume: jest.fn(() => Promise.resolve()),
  restoreAlarmVolume: jest.fn(() => Promise.resolve()),
  stopNativeAlarm: jest.fn(() => Promise.resolve(true)),
  isNativeAlarmRunning: jest.fn(() => Promise.resolve(false)),
}));

import { useAlarmController } from '../../screens/AlarmScreen/hooks/useAlarmController';

const taken = (scheduledTime: string) => ({
  medicineId: 'm1',
  reminderTimeId: 'r1',
  status: 'taken',
  scheduledTime,
});

async function openAt(now: Date, ringAt: Date, extra: Record<string, unknown> = {}) {
  jest.setSystemTime(now);
  mockRoute.params = {
    medicineId: 'm1',
    reminderTimeId: 'r1',
    scheduledTime: String(ringAt.getTime()),
    ...extra,
  };
  const view = renderHook(() => useAlarmController());
  await act(async () => undefined);
  return view;
}

const RING = new Date(2026, 11, 24, 23, 59);
const AFTER_MIDNIGHT = new Date(2026, 11, 25, 0, 2);

describe('AlarmScreen — gece yarısını geçen doz', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    mockLogs.length = 0;
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('dünkü doz alınmışsa ekran kapanır', async () => {
    mockLogs.push(taken('2026-12-24T23:59:00'));
    const view = await openAt(AFTER_MIDNIGHT, RING);
    expect(mockDispatch).toHaveBeenCalledTimes(1);
    view.unmount();
  });

  it('kayıt başka günün dozuna aitse ekran açık kalır', async () => {
    mockLogs.push(taken('2026-12-23T23:59:00'));
    const view = await openAt(AFTER_MIDNIGHT, RING);
    expect(mockDispatch).not.toHaveBeenCalled();
    view.unmount();
  });

  it.each([
    [
      'gece yarısından sonra ertelenince bu akşamın alarmı atlanmaz',
      AFTER_MIDNIGHT,
      RING,
      {},
      false,
    ],
    [
      'gece yarısından sonra çalan erteleme yeniden ertelenince de atlanmaz',
      new Date(2026, 11, 25, 0, 8),
      new Date(2026, 11, 25, 0, 7),
      { isSnooze: true },
      false,
    ],
    [
      'aynı gün içinde ertelenince sonraki alarm yarına kurulur',
      new Date(2026, 11, 24, 23, 59, 30),
      RING,
      {},
      true,
    ],
  ])('%s', async (_name, now, ringAt, extra, forceNextDay) => {
    const view = await openAt(now, ringAt, extra);
    await act(async () => {
      const done = view.result.current.handleSnooze();
      await jest.advanceTimersByTimeAsync(3_000);
      await done;
    });
    expect(mockSchedule).toHaveBeenCalledTimes(1);
    expect(mockSchedule.mock.calls[0][4]).toBe(forceNextDay);
    view.unmount();
  });
});
