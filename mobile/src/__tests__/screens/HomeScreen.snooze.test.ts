/** Ana sayfadan erteleme: hak yalnız bildirim gerçekten kurulunca düşer, bitince ertelenmez. */
import { act, renderHook } from '@testing-library/react-native';

const mockSchedule = jest.fn();
const mockCreateSnooze = jest.fn();
const mockSuccess = jest.fn();
const mockError = jest.fn();
const mockState = {
  medicines: [],
  reminderTimes: [],
  medicineLogs: [],
  snoozes: [],
  doseSnoozeCounts: {} as Record<string, number>,
  settings: { maxSnoozeCount: 3 },
  createSnooze: (...args: unknown[]) => mockCreateSnooze(...args),
  getTodayReminders: () => [],
  getLowStockMedicines: () => [],
  getCurrentStreak: () => 0,
  markMissedReminders: jest.fn(),
};

jest.mock('react-native', () => ({
  AppState: { currentState: 'active', addEventListener: () => ({ remove: () => undefined }) },
  NativeModules: {},
  Platform: { OS: 'android' },
  StyleSheet: { create: <T>(s: T): T => s, flatten: <T>(s: T): T => s },
}));
jest.mock('react-native-haptic-feedback', () => ({
  __esModule: true,
  default: { trigger: jest.fn() },
}));
jest.mock('../../stores/medicineStore', () => ({
  useMedicineStore: Object.assign(
    (selector?: (s: typeof mockState) => unknown) => (selector ? selector(mockState) : mockState),
    { getState: () => mockState }
  ),
}));
jest.mock('../../contexts/ThemeContext', () => ({
  useTheme: () => ({ colors: {}, isDark: false }),
}));
jest.mock('../../contexts/LanguageContext', () => ({ useLanguage: () => ({ language: 'tr' }) }));
jest.mock('../../contexts/AuthContext', () => ({ useAuth: () => ({ user: null }) }));
jest.mock('../../hooks/useUserProfile', () => ({ useUserProfile: () => ({ profile: null }) }));
jest.mock('../../contexts/AlertContext', () => ({
  useAlert: () => ({ showSuccess: mockSuccess, showError: mockError }),
}));
jest.mock('../../utils/notifications', () => ({
  scheduleSnoozeNotification: (...args: unknown[]) => mockSchedule(...args),
}));
jest.mock('../../utils/persistentNotification', () => ({
  checkAndShowPersistentNotifications: jest.fn(() => Promise.resolve()),
  dismissAllPersistentNotifications: jest.fn(() => Promise.resolve()),
}));
jest.mock('../../services/widgetService', () => ({ refreshWidget: jest.fn() }));
jest.mock('../../screens/HomeScreen/helpers', () => ({
  getRelativeTimeText: jest.fn(),
  getTimeSlotKey: jest.fn(),
  groupRemindersBySlot: () => ({ morning: [], noon: [], evening: [], night: [] }),
}));

import { useHomeController } from '../../screens/HomeScreen/hooks/useHomeController';

const reminder = {
  medicine: { id: 'm1', name: 'Deneme' },
  reminderTime: { id: 'r1', medicineId: 'm1', time: '08:00' },
} as never;

async function snooze() {
  const view = renderHook(() => useHomeController());
  await act(async () => {
    await view.result.current.handleSnooze(reminder, 10);
  });
  view.unmount();
}

describe('Ana sayfa — erteleme', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date(2026, 11, 25, 8, 5) });
    jest.clearAllMocks();
    mockState.doseSnoozeCounts = { 'r1|2026-12-25': 1 };
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('kurulan bildirimin kimliğiyle kaydeder', async () => {
    const triggerTime = new Date(2026, 11, 25, 8, 15);
    mockSchedule.mockResolvedValue({ notificationId: 'snooze-m1-r1-x', triggerTime });
    await snooze();

    expect(mockSchedule.mock.calls[0][0]).toMatchObject({ snoozeCount: 2 });
    expect(mockCreateSnooze).toHaveBeenCalledWith(
      'm1',
      'r1',
      '2026-12-25T08:00:00',
      triggerTime,
      'snooze-m1-r1-x',
      mockSchedule.mock.calls[0][0].snoozeId
    );
    expect(mockSuccess).toHaveBeenCalledTimes(1);
  });

  it('bildirim kurulamazsa hak düşmez ve "ertelendi" denmez', async () => {
    mockSchedule.mockResolvedValue(null);
    await snooze();

    expect(mockCreateSnooze).not.toHaveBeenCalled();
    expect(mockSuccess).not.toHaveBeenCalled();
    expect(mockError).toHaveBeenCalledTimes(1);
  });

  it('hak bittiyse ertelemez', async () => {
    mockState.doseSnoozeCounts = { 'r1|2026-12-25': 3 };
    await snooze();

    expect(mockSchedule).not.toHaveBeenCalled();
    expect(mockError.mock.calls[0][0]).toBe('Erteleme hakkı bitti');
  });
});
