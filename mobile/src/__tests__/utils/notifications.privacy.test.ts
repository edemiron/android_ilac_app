/**
 * "Hatirlatmalarda ilac adini gizle" — ad ve doz bildirime HIC yazilmaz.
 * Gerekce: src/utils/notifications/content.ts (GİZLİLİK notu).
 */

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

const mockScheduleNativeAlarmWithDetails = jest.fn().mockResolvedValue(true);

jest.mock('react-native', () => ({
  Platform: { OS: 'android' },
  NativeModules: {
    AlarmModule: {
      scheduleNativeAlarm: jest.fn().mockResolvedValue(true),
      scheduleNativeAlarmWithDetails: (...args: unknown[]) =>
        mockScheduleNativeAlarmWithDetails(...args),
      cancelNativeAlarm: jest.fn().mockResolvedValue(true),
      cancelAlarmNotification: jest.fn().mockResolvedValue(true),
    },
  },
}));

jest.mock('@notifee/react-native', () => ({
  __esModule: true,
  default: {
    createTriggerNotification: jest.fn().mockResolvedValue('notification-id'),
    createChannel: jest.fn().mockResolvedValue('channel-id'),
    cancelNotification: jest.fn().mockResolvedValue(undefined),
    cancelDisplayedNotification: jest.fn().mockResolvedValue(undefined),
    getTriggerNotificationIds: jest.fn().mockResolvedValue([]),
    getTriggerNotifications: jest.fn().mockResolvedValue([]),
    getDisplayedNotifications: jest.fn().mockResolvedValue([]),
  },
  TriggerType: { TIMESTAMP: 0 },
  AlarmType: { SET_ALARM_CLOCK: 4 },
  AndroidImportance: { HIGH: 4 },
  AndroidVisibility: { PUBLIC: 1, PRIVATE: 0 },
  AndroidCategory: { ALARM: 4, REMINDER: 5 },
  AndroidStyle: { BIGTEXT: 1 },
}));

jest.mock('../../utils/logger', () => ({
  createScopedLogger: () => ({
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  }),
}));

import notifee from '@notifee/react-native';
import { HIDDEN_MEDICINE_NAME, resolveShownMedicine } from '../../utils/notifications/content';
import {
  scheduleMedicineNotification,
  scheduleSnoozeNotification,
} from '../../utils/notifications/schedule';
import { createDefaultUserSettings } from '../../utils/defaultSettings';
import type { Medicine, ReminderTime } from '../../types';

const mocked = notifee as unknown as Record<string, jest.Mock>;

const medicine = {
  id: 'med-1',
  name: 'Gizlenecekilac',
  dosage: '777mg',
  isActive: true,
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  color: '#FF6B6B',
  frequency: 1,
  startDate: '2024-01-01',
} as unknown as Medicine;

const reminderTime = {
  id: 'rt-1',
  medicineId: 'med-1',
  time: '08:00',
  isEnabled: true,
} as unknown as ReminderTime;

const hidden = createDefaultUserSettings({ hideMedicineNameInReminders: true });
const shown = createDefaultUserSettings({ hideMedicineNameInReminders: false });

/** Bildirimin kullaniciya GORUNEN butun metni + `data` ile tasinan ad. */
const visibleText = (config: any): string =>
  JSON.stringify([
    config.title,
    config.subtitle,
    config.body,
    config.android?.style,
    config.data?.medicineName,
  ]);

beforeEach(() => {
  jest.clearAllMocks();
  mocked.getTriggerNotificationIds.mockResolvedValue([]);
  mocked.getDisplayedNotifications.mockResolvedValue([]);
});

describe('resolveShownMedicine', () => {
  it('ayar kapaliyken adi ve dozu oldugu gibi verir', () => {
    expect(resolveShownMedicine({ name: 'Parol', dosage: '500mg' }, false)).toEqual({
      name: 'Parol',
      dosage: '500mg',
    });
  });

  it('ayar acikken genel bir ad verir, dozu dusurur', () => {
    expect(resolveShownMedicine({ name: 'Parol', dosage: '500mg' }, true)).toEqual({
      name: HIDDEN_MEDICINE_NAME,
      dosage: undefined,
    });
  });
});

describe('doz alarmi (ana + yedekler)', () => {
  it('ayar acikken hicbir bildirimde ad ya da doz gecmez; gorunurluk PRIVATE', async () => {
    await scheduleMedicineNotification(medicine, reminderTime, hidden, true);

    const configs = mocked.createTriggerNotification.mock.calls.map(call => call[0]);
    expect(configs.length).toBeGreaterThan(1); // ana + yedekler
    for (const config of configs) {
      expect(visibleText(config)).not.toContain('Gizlenecekilac');
      expect(visibleText(config)).not.toContain('777mg');
      expect(config.title).toBe(HIDDEN_MEDICINE_NAME);
      expect(config.android.visibility).toBe(0);
      // Karar yine DOGRU ilaca yazilir: kimlikler `data`da durur.
      expect(config.data.medicineId).toBe('med-1');
      expect(config.data.reminderTimeId).toBe('rt-1');
    }
  });

  it('ayar acikken native tasiyici bildirime ad ve doz GONDERILMEZ', async () => {
    await scheduleMedicineNotification(medicine, reminderTime, hidden, true);

    expect(mockScheduleNativeAlarmWithDetails).toHaveBeenCalled();
    for (const call of mockScheduleNativeAlarmWithDetails.mock.calls) {
      expect(JSON.stringify(call)).not.toContain('Gizlenecekilac');
      expect(JSON.stringify(call)).not.toContain('777mg');
    }
  });

  it('ayar kapaliyken davranis degismez: ad ve doz gorunur, gorunurluk PUBLIC', async () => {
    await scheduleMedicineNotification(medicine, reminderTime, shown, true);

    const config = mocked.createTriggerNotification.mock.calls[0][0];
    expect(config.title).toBe('Gizlenecekilac (777mg)');
    expect(config.data.medicineName).toBe('Gizlenecekilac');
    expect(config.android.visibility).toBe(1);
    expect(JSON.stringify(mockScheduleNativeAlarmWithDetails.mock.calls[0])).toContain(
      'Gizlenecekilac'
    );
  });
});

describe('erteleme bildirimi', () => {
  const snooze = (settings: typeof hidden) =>
    scheduleSnoozeNotification({
      medicine,
      reminderTime,
      snoozeId: 's1',
      originalScheduledTime: '2026-11-13T08:00:00',
      snoozeCount: 1,
      settings,
    });

  it('ayar acikken ad ve doz gecmez', async () => {
    await snooze(hidden);

    const config = mocked.createTriggerNotification.mock.calls[0][0];
    expect(visibleText(config)).not.toContain('Gizlenecekilac');
    expect(visibleText(config)).not.toContain('777mg');
    expect(config.android.visibility).toBe(0);
    for (const call of mockScheduleNativeAlarmWithDetails.mock.calls) {
      expect(JSON.stringify(call)).not.toContain('Gizlenecekilac');
    }
  });

  it('ayar kapaliyken ad gorunur', async () => {
    await snooze(shown);
    expect(mocked.createTriggerNotification.mock.calls[0][0].title).toContain('Gizlenecekilac');
  });
});
