/**
 * Alarm ekranındaki "Geç mi Kaldım?" penceresi:
 *  - "Hatırlatmalarda ilaç adını gizle" açık ve telefon kilitliyken ad pencerede de yazmaz,
 *    kilit açılınca geri gelir;
 *  - süre, dozun gerçek zamanından hesaplanır; bilinmiyorsa ya da doz gecikmemişse yazılmaz.
 *
 * Denetleyici, gizleme hook'u ve pencere GERÇEK; yalnız native sınırlar taklit edilir.
 */
import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';

const mockIsDeviceLocked = jest.fn();
const mockRoute: { params: Record<string, unknown> } = { params: {} };
let mockHideName = true;
let mockLanguage = 'tr';

jest.mock('react-native', () => ({
  __esModule: true,
  View: 'View',
  Text: 'Text',
  ScrollView: 'ScrollView',
  TouchableOpacity: 'TouchableOpacity',
  Pressable: 'Pressable',
  Modal: 'Modal',
  KeyboardAvoidingView: 'KeyboardAvoidingView',
  ActivityIndicator: 'ActivityIndicator',
  AppState: { currentState: 'active', addEventListener: () => ({ remove: () => undefined }) },
  DeviceEventEmitter: { addListener: () => ({ remove: () => undefined }) },
  Vibration: { vibrate: jest.fn(), cancel: jest.fn() },
  Animated: { View: 'Animated.View', Value: jest.fn(() => ({ setValue: jest.fn() })) },
  NativeModules: {},
  Platform: { OS: 'android' },
  StyleSheet: {
    create: <T,>(s: T): T => s,
    flatten: <T,>(s: T): T => s,
    hairlineWidth: 1,
  },
  useWindowDimensions: () => ({ width: 360, height: 800, scale: 2, fontScale: 1 }),
}));
jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'MaterialCommunityIcons');
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ dispatch: jest.fn(), reset: jest.fn(), canGoBack: () => false }),
  useRoute: () => mockRoute,
  CommonActions: { reset: (state: unknown) => ({ type: 'RESET', payload: state }) },
}));
jest.mock('../../screens/AlarmScreen/hooks/useOpenAlarmRecord', () => ({
  useOpenAlarmRecord: jest.fn(),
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
  useLanguage: () => ({ t: (key: string) => key, language: mockLanguage }),
}));
jest.mock('../../contexts/ThemeContext', () => ({
  useTheme: () => ({
    colors: { card: '#FFFFFF', text: '#0F172A', textSecondary: '#64748B', border: '#E2E8F0' },
    isDark: false,
  }),
}));
jest.mock('../../hooks/useReduceMotion', () => ({ useReduceMotion: () => true }));
jest.mock('../../hooks/useSeniorMode', () => ({ useSeniorMode: () => false }));
jest.mock('../../stores/medicineStore', () => {
  const medicine = {
    id: 'm1',
    name: 'Parol',
    dosage: '500 mg',
    color: '#4ECDC4',
    instructions: 'any_time',
    isActive: true,
  };
  const state = {
    getMedicineById: () => medicine,
    getReminderTimesForMedicine: () => [{ id: 'r1', medicineId: 'm1', time: '08:00' }],
    dismissAlarm: jest.fn(),
    medicineLogs: [],
    snoozes: [],
    doseSnoozeCounts: {},
    get settings() {
      return {
        vibrationEnabled: false,
        ttsEnabled: false,
        hideMedicineNameInReminders: mockHideName,
      };
    },
  };
  return {
    useMedicineStore: Object.assign(
      (selector?: (s: unknown) => unknown) => (selector ? selector(state) : state),
      { getState: () => state }
    ),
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
  scheduleSnoozeNotification: jest.fn(),
  scheduleMedicineNotification: jest.fn(() => Promise.resolve('alarm-m1-r1')),
  dismissNotification: jest.fn(() => Promise.resolve()),
  cancelMedicineNotifications: jest.fn(),
}));
jest.mock('../../utils/notifications/schedule', () => ({}));
jest.mock('../../utils/notifications/content', () => ({ HIDDEN_MEDICINE_NAME: 'İlaç zamanı' }));
jest.mock('../../utils/notifications/nativeAlarm', () => ({
  ALARM_KIND_MAIN: 'main',
  ALARM_KIND_SNOOZE: 'snooze',
  cancelNativeAlarmNotification: jest.fn(() => Promise.resolve(true)),
  cancelNativeAlarmResources: jest.fn(() => Promise.resolve()),
  ensureSafeAlarmVolume: jest.fn(() => Promise.resolve()),
  restoreAlarmVolume: jest.fn(() => Promise.resolve()),
  stopNativeAlarm: jest.fn(() => Promise.resolve(true)),
  isNativeAlarmRunning: jest.fn(() => Promise.resolve(false)),
  isDeviceLocked: () => mockIsDeviceLocked(),
}));
jest.mock('../../components/common/SkipReasonModal', () => ({
  SkipReasonModal: 'SkipReasonModal',
}));

import AlarmScreen from '../../screens/AlarmScreen';

const NOW = new Date(2026, 11, 28, 10, 30);
const at = (day: number, hh: number, mm: number) => new Date(2026, 11, day, hh, mm);
const DURATION = /\d+ (gün|sa|dk|days?|h|min)\b/;

async function openGuide(params: Record<string, unknown> = {}) {
  mockRoute.params = { medicineId: 'm1', reminderTimeId: 'r1', ...params };
  const view = render(<AlarmScreen />);
  await act(async () => undefined);
  const guide =
    mockLanguage === 'tr' ? 'Geç mi Kaldım? Ne Yapmalıyım?' : 'Running late? What should I do?';
  fireEvent.press(view.getByText(guide));
  const sheetText = () => {
    const modal = view.UNSAFE_root.findByType('Modal' as never);
    expect(modal.props.visible).toBe(true);
    return modal
      .findAllByType('Text' as never)
      .map((node: { props: { children?: unknown } }) => [node.props.children].flat().join(''))
      .join('\n');
  };
  return { view, sheetText };
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(NOW);
  mockIsDeviceLocked.mockReset().mockResolvedValue(false);
  mockHideName = true;
  mockLanguage = 'tr';
});
afterEach(() => {
  jest.useRealTimers();
});

describe('"Geç mi Kaldım?" penceresi — ilaç adının gizliliği', () => {
  it.each(['tr', 'en'])('kilitliyken ad yok, kilit açılınca var (%s)', async language => {
    mockLanguage = language;
    mockIsDeviceLocked.mockResolvedValue(true);
    const { view, sheetText } = await openGuide({ scheduledTime: '2026-12-28T08:00:00' });

    expect(sheetText()).toMatch(DURATION); // gizlenen yalnız ad; süre bilgisi kalır
    expect(JSON.stringify(view.toJSON())).not.toContain('Parol');

    mockIsDeviceLocked.mockResolvedValue(false);
    await act(async () => {
      await jest.advanceTimersByTimeAsync(1500);
    });
    expect(sheetText()).toContain('Parol');
    view.unmount();
  });

  it('gizleme ayarı kapalıysa ad yazar', async () => {
    mockHideName = false;
    mockIsDeviceLocked.mockResolvedValue(true);
    const { view, sheetText } = await openGuide({ scheduledTime: '2026-12-28T08:00:00' });
    expect(sheetText()).toContain('Parol için planlanan saatten');
    view.unmount();
  });
});

describe('"Geç mi Kaldım?" penceresi — gecikme süresi', () => {
  it('kilit ekranından açılan alarmın epoch-ms zamanını okur', async () => {
    const { view, sheetText } = await openGuide({ scheduledTime: String(at(28, 8, 0).getTime()) });
    expect(sheetText()).toContain('2 sa 30 dk geçti');
    view.unmount();
  });

  it('dün kalan dozda tam süreyi yazar', async () => {
    const { view, sheetText } = await openGuide({ scheduledTime: '2026-12-27T08:00:00' });
    expect(sheetText()).toContain('1 gün 2 sa 30 dk geçti');
    view.unmount();
  });

  it.each([
    ['zamanı olmayan', undefined],
    ['geçersiz saatli', 'bozuk'],
    ['saati henüz gelmemiş', '2026-12-28T11:00:00'],
    ['tam şimdi çalan', '2026-12-28T10:30:00'],
  ])('%s dozda süre yazmaz', async (_label, scheduledTime) => {
    const { view, sheetText } = await openGuide({ scheduledTime });
    expect(sheetText()).not.toMatch(DURATION);
    expect(sheetText()).toContain('çift doz almayın');
    view.unmount();
  });

  it('süre, ekranın açıldığı an değil pencerenin açıldığı ana göredir', async () => {
    mockRoute.params = {
      medicineId: 'm1',
      reminderTimeId: 'r1',
      scheduledTime: '2026-12-28T10:30:00',
    };
    const view = render(<AlarmScreen />);
    await act(async () => undefined);
    jest.setSystemTime(at(28, 10, 32));
    fireEvent.press(view.getByText('Geç mi Kaldım? Ne Yapmalıyım?'));
    expect(JSON.stringify(view.toJSON())).toContain('planlanan saatten 2 dk geçti');
    view.unmount();
  });

  it('ertelenen dozda süre erteleme anından değil dozun kendi saatinden sayılır', async () => {
    const { view, sheetText } = await openGuide({
      scheduledTime: '2026-12-28T10:25:00',
      originalScheduledTime: '2026-12-28T08:00:00',
      isSnooze: 'true',
    });
    expect(sheetText()).toContain('2 sa 30 dk geçti');
    view.unmount();
  });
});
