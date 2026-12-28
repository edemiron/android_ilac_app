/**
 * AlarmScreen alarmı ne zaman devralır?
 *
 * Telefon kilitliyken JS alarmı, ekran görünmeden önce öğrenir. Tam ekran bildirimlerini ya da
 * native ses servisini o anda kapatırsa sistemin alarmı kilidin üstünde açacağı bildirim kalmaz.
 */
import { AppState, DeviceEventEmitter } from 'react-native';
import { act, renderHook } from '@testing-library/react-native';

const mockCancelNative = jest.fn(() => Promise.resolve(true));
const mockStopNative = jest.fn(() => Promise.resolve(true));
const mockIsNativeRunning = jest.fn(() => Promise.resolve(true));
const mockCancelResources = jest.fn(() => Promise.resolve());
const mockDismiss = jest.fn((_id: string) => Promise.resolve());
const mockPlay = jest.fn();
const mockDispatch = jest.fn();

type State = 'active' | 'background';
type Listener = (value: unknown) => void;

jest.mock('react-native', () => {
  // `emit` yalnız bu testte var: olayı kayıtlı dinleyicilere iletir.
  const createEmitter = () => {
    const listeners = new Set<Listener>();
    return {
      emit: (value: unknown) => listeners.forEach(listener => listener(value)),
      addEventListener: (_type: string, listener: Listener) => {
        listeners.add(listener);
        return { remove: () => listeners.delete(listener) };
      },
    };
  };
  const actions = createEmitter();
  return {
    AppState: { ...createEmitter(), currentState: 'active' },
    DeviceEventEmitter: { emit: actions.emit, addListener: actions.addEventListener },
    Vibration: { vibrate: jest.fn(), cancel: jest.fn() },
    Animated: { Value: jest.fn(() => ({ setValue: jest.fn() })) },
    NativeModules: {},
    Platform: { OS: 'android' },
    StyleSheet: { create: <T>(s: T): T => s, flatten: <T>(s: T): T => s },
  };
});

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ dispatch: mockDispatch, reset: jest.fn(), canGoBack: () => false }),
  useRoute: () => ({
    params: { medicineId: 'm1', reminderTimeId: 'r1', scheduledTime: '2026-12-24T09:00:00' },
  }),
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
    getReminderTimesForMedicine: () => [{ id: 'r1', medicineId: 'm1', time: '09:00' }],
    dismissAlarm: jest.fn(),
    medicineLogs: [],
    snoozes: [],
    settings: { vibrationEnabled: true, ttsEnabled: false },
  };
  return {
    useMedicineStore: Object.assign(() => state, { getState: () => state }),
    whenNotificationWorkSettled: () => Promise.resolve(),
  };
});
jest.mock('../../utils/alarmSoundManager', () => ({
  playAlarmSound: (...args: unknown[]) => mockPlay(...args),
  stopAlarmSound: jest.fn(() => Promise.resolve()),
  duckAlarmSound: jest.fn(),
  unduckAlarmSound: jest.fn(),
}));
jest.mock('../../utils/advancedSpeech', () => ({
  stopAdvancedSpeaking: jest.fn(() => Promise.resolve()),
  speakAlarmNotification: jest.fn(() => Promise.resolve()),
}));
jest.mock('../../utils/notifications', () => ({
  scheduleSnoozeNotification: jest.fn(),
  scheduleMedicineNotification: jest.fn(),
  dismissNotification: (id: string) => mockDismiss(id),
  cancelMedicineNotifications: jest.fn(),
}));
jest.mock('../../utils/notifications/continuity', () => ({ ensureUpcomingAlarms: jest.fn() }));
jest.mock('../../utils/notifications/nativeAlarm', () => ({
  ALARM_KIND_MAIN: 'main',
  ALARM_KIND_SNOOZE: 'snooze',
  cancelNativeAlarmNotification: () => mockCancelNative(),
  cancelNativeAlarmResources: () => mockCancelResources(),
  ensureSafeAlarmVolume: jest.fn(() => Promise.resolve()),
  restoreAlarmVolume: jest.fn(() => Promise.resolve()),
  stopNativeAlarm: () => mockStopNative(),
  isNativeAlarmRunning: () => mockIsNativeRunning(),
}));

import { useAlarmController } from '../../screens/AlarmScreen/hooks/useAlarmController';
import { useConsentPromptStore } from '../../services/consentPrompt';

const appState = AppState as unknown as { currentState: State; emit: (next: State) => void };
const nativeActions = DeviceEventEmitter as unknown as { emit: (event: object) => void };

function emitAppState(next: State) {
  appState.currentState = next;
  appState.emit(next);
}

function pressNativeButton(action: string, reminderTimeId: string) {
  nativeActions.emit({ action, medicineId: 'm1', reminderTimeId });
}

async function mountIn(state: State) {
  appState.currentState = state;
  const view = renderHook(() => useAlarmController());
  await act(async () => undefined);
  return view;
}

describe('AlarmScreen alarmı görünür olunca devralır', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    mockIsNativeRunning.mockResolvedValue(true);
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('arka plandayken tam ekran bildirimlerine ve native sese dokunmaz', async () => {
    const view = await mountIn('background');
    await act(async () => {
      await jest.advanceTimersByTimeAsync(10_000);
    });

    expect(mockDismiss).not.toHaveBeenCalled();
    expect(mockCancelNative).not.toHaveBeenCalled();
    expect(mockStopNative).not.toHaveBeenCalled();
    expect(mockPlay).not.toHaveBeenCalled();
    view.unmount();
  });

  it('ekran görününce bildirimi kapatır ve sesi bir kez devralır', async () => {
    const view = await mountIn('background');
    await act(async () => emitAppState('active'));

    expect(mockDismiss).toHaveBeenCalledWith('alarm-m1-r1');
    expect(mockCancelNative).toHaveBeenCalledTimes(1);
    expect(mockStopNative).toHaveBeenCalledTimes(1);
    expect(mockPlay).toHaveBeenCalledTimes(1);
    view.unmount();
  });

  it('uygulama zaten açıksa beklemez', async () => {
    const view = await mountIn('active');

    expect(mockCancelNative).toHaveBeenCalledTimes(1);
    expect(mockPlay).toHaveBeenCalledTimes(1);
    view.unmount();
  });

  // Alarm bağlantısını React Navigation, App.tsx'teki `navigateToAlarmScreen`e uğramadan da açar.
  it('hangi yoldan açılırsa açılsın üstünde rıza penceresi bırakmaz', async () => {
    useConsentPromptStore.setState({ kind: 'ai' });
    const view = await mountIn('active');

    expect(useConsentPromptStore.getState().kind).toBeNull();
    view.unmount();
  });

  it('native ses çalmıyorsa görünmeden de çalar, ama bildirimi yerinde bırakır', async () => {
    mockIsNativeRunning.mockResolvedValue(false);
    const view = await mountIn('background');
    await act(async () => {
      await jest.advanceTimersByTimeAsync(3_000);
    });

    expect(mockPlay).toHaveBeenCalledTimes(1);
    expect(mockCancelNative).not.toHaveBeenCalled();
    view.unmount();
  });

  it.each(['take', 'snooze'])(
    'bildirimdeki native %s düğmesi ekranı kapatır, yeni kurulan alarmı silmez',
    async action => {
      const view = await mountIn('background');
      await act(async () => {
        pressNativeButton(action, 'r1');
      });

      expect(mockDispatch).toHaveBeenCalledTimes(1);
      expect(mockCancelResources).not.toHaveBeenCalled();
      await act(async () => emitAppState('active'));
      expect(mockPlay).not.toHaveBeenCalled();
      view.unmount();
    }
  );

  it('başka dozun düğmesi bu ekranı kapatmaz', async () => {
    const view = await mountIn('active');
    await act(async () => {
      pressNativeButton('take', 'baska');
    });

    expect(mockDispatch).not.toHaveBeenCalled();
    view.unmount();
  });
});
