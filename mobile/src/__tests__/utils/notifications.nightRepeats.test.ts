/**
 * Gece yinelemesi — Gece Modu icindeki doz tek calmayla kacmasin.
 * Gerekce: src/utils/notifications/nightRepeats.ts dosya basi.
 */

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

const mockScheduleNativeAlarm = jest.fn().mockResolvedValue(true);
const mockCancelNativeAlarm = jest.fn().mockResolvedValue(true);
const mockCancelAlarmNotification = jest.fn().mockResolvedValue(true);

jest.mock('react-native', () => ({
  Platform: { OS: 'android' },
  NativeModules: {
    AlarmModule: {
      scheduleNativeAlarm: (...args: unknown[]) => mockScheduleNativeAlarm(...args),
      cancelNativeAlarm: (...args: unknown[]) => mockCancelNativeAlarm(...args),
      cancelAlarmNotification: (...args: unknown[]) => mockCancelAlarmNotification(...args),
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
import { resolveNotificationBehavior } from '../../utils/notifications/behavior';
import { cancelMedicineNotifications, cancelNotification } from '../../utils/notifications/cancel';
import { ensureUpcomingAlarms } from '../../utils/notifications/continuity';
import {
  belongsToMedicine,
  getNightRepeatNotificationId,
  isAlarmNotificationId,
  isNightRepeatNotificationId,
} from '../../utils/notifications/ids';
import { MAX_NIGHT_REPEATS, resolveNightRepeatDates } from '../../utils/notifications/nightRepeats';
import {
  scheduleMedicineNotification,
  scheduleSnoozeNotification,
} from '../../utils/notifications/schedule';
import { createDefaultUserSettings } from '../../utils/defaultSettings';
import type { Medicine, ReminderTime } from '../../types';

const mocked = notifee as unknown as Record<string, jest.Mock>;

const medicine = {
  id: 'med-1',
  name: 'Aspirin',
  dosage: '500mg',
  isActive: true,
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  color: '#FF6B6B',
  frequency: 1,
  startDate: '2024-01-01',
} as unknown as Medicine;

const nightReminder = {
  id: 'rt-night',
  medicineId: 'med-1',
  time: '23:30',
  isEnabled: true,
} as unknown as ReminderTime;

const dayReminder = { ...nightReminder, id: 'rt-day', time: '21:00' } as ReminderTime;

/** Gece Modu 23:00-07:00, tam ekran alarm acik, erteleme 5 dk x 3. */
const nightSettings = createDefaultUserSettings({
  fullScreenAlarmEnabled: true,
  quietHoursEnabled: true,
  quietHoursStart: '23:00',
  quietHoursEnd: '07:00',
  snoozeDuration: 5,
  maxSnoozeCount: 3,
});

const NOW = new Date(2026, 10, 12, 20, 0, 0); // 12 Kasim 2026 20:00 yerel
const NIGHT_DOSE = new Date(2026, 10, 12, 23, 30, 0);
const MINUTE = 60 * 1000;

const triggerCalls = () =>
  mocked.createTriggerNotification.mock.calls.map(([config, trigger]) => ({
    id: config.id as string,
    timestamp: trigger.timestamp as number,
    config,
  }));

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
  jest.setSystemTime(NOW);
  mocked.getTriggerNotificationIds.mockResolvedValue([]);
  mocked.getTriggerNotifications.mockResolvedValue([]);
  mocked.getDisplayedNotifications.mockResolvedValue([]);
});

afterEach(() => {
  jest.useRealTimers();
});

describe('gece yinelemesi kimlikleri', () => {
  it('ilaca aittir ama ana alarm sayilmaz', () => {
    const id = getNightRepeatNotificationId('med-1', 'rt-night', 2);
    expect(id).toBe('repeat-med-1-rt-night-2');
    expect(isNightRepeatNotificationId(id)).toBe(true);
    expect(isAlarmNotificationId(id)).toBe(false);
    expect(belongsToMedicine(id, 'med-1')).toBe(true);
    expect(belongsToMedicine(id, 'med-2')).toBe(false);
  });
});

describe('resolveNightRepeatDates', () => {
  const behaviorAt = (date: Date, overrides = {}) =>
    resolveNotificationBehavior(medicine, { ...nightSettings, ...overrides }, date);

  it('gece dozunda erteleme suresi araliginda, erteleme sayisi kadar an verir', () => {
    const dates = resolveNightRepeatDates(behaviorAt(NIGHT_DOSE), NIGHT_DOSE);
    expect(dates.map(date => (date.getTime() - NIGHT_DOSE.getTime()) / MINUTE)).toEqual([
      5, 10, 15,
    ]);
  });

  it('kullanicinin erteleme ayarini kullanir', () => {
    const behavior = behaviorAt(NIGHT_DOSE, { snoozeDuration: 10, maxSnoozeCount: 2 });
    const dates = resolveNightRepeatDates(behavior, NIGHT_DOSE);
    expect(dates.map(date => (date.getTime() - NIGHT_DOSE.getTime()) / MINUTE)).toEqual([10, 20]);
  });

  it('gunduz dozunda yineleme vermez', () => {
    const dayDose = new Date(2026, 10, 12, 21, 0, 0);
    expect(resolveNightRepeatDates(behaviorAt(dayDose), dayDose)).toEqual([]);
  });

  it('tam ekran alarm ayari tumden kapaliysa yineleme vermez', () => {
    const behavior = behaviorAt(NIGHT_DOSE, { fullScreenAlarmEnabled: false });
    expect(resolveNightRepeatDates(behavior, NIGHT_DOSE)).toEqual([]);
  });

  it('yineleme sayisini ust sinirla keser, bozuk ayarda varsayilana doner', () => {
    const many = behaviorAt(NIGHT_DOSE, { maxSnoozeCount: 99 });
    expect(resolveNightRepeatDates(many, NIGHT_DOSE)).toHaveLength(MAX_NIGHT_REPEATS);
    const broken = behaviorAt(NIGHT_DOSE, { snoozeDuration: 0, maxSnoozeCount: Number.NaN });
    const dates = resolveNightRepeatDates(broken, NIGHT_DOSE);
    expect(dates.map(date => (date.getTime() - NIGHT_DOSE.getTime()) / MINUTE)).toEqual([
      5, 10, 15,
    ]);
  });
});

describe('scheduleMedicineNotification — gece dozu', () => {
  it('ana bildirimle birlikte yinelemeleri kurar; karar AYNI doza yazilir', async () => {
    await scheduleMedicineNotification(medicine, nightReminder, nightSettings, true);

    const repeats = triggerCalls().filter(call => isNightRepeatNotificationId(call.id));
    expect(repeats.map(call => call.id)).toEqual([
      'repeat-med-1-rt-night-1',
      'repeat-med-1-rt-night-2',
      'repeat-med-1-rt-night-3',
    ]);
    expect(repeats.map(call => (call.timestamp - NIGHT_DOSE.getTime()) / MINUTE)).toEqual([
      5, 10, 15,
    ]);

    const main = triggerCalls().find(call => call.id === 'alarm-med-1-rt-night');
    expect(main?.timestamp).toBe(NIGHT_DOSE.getTime());
    for (const repeat of repeats) {
      // Yinelemeden "Aldim" denirse doz, yinelemenin degil DOZUN saatine yazilir.
      expect(repeat.config.data.scheduledTime).toBe(main?.config.data.scheduledTime);
      expect(repeat.config.data.isNightRepeat).toBe('true');
      // Sesli kanal + ayni dugmeler; tam ekran yok.
      expect(repeat.config.android.channelId).toBe(main?.config.android.channelId);
      expect(repeat.config.android.actions).toEqual(main?.config.android.actions);
      expect(repeat.config.android.fullScreenAction).toBeUndefined();
      // Gecici: bir sonraki yineleme gelince kendiliginden kalkar.
      expect(repeat.config.android.timeoutAfter).toBe(5 * MINUTE);
    }
    // Kalici olan ana bildirimdir.
    expect(main?.config.android.timeoutAfter).toBeUndefined();
    // Gece Modu'nda native (tam ekran + ses servisi) alarm kurulmaz.
    expect(mockScheduleNativeAlarm).not.toHaveBeenCalledWith(
      NIGHT_DOSE.getTime(),
      expect.anything(),
      expect.anything(),
      'main',
      expect.anything()
    );
  });

  it('gunduz dozunda yineleme kurmaz', async () => {
    await scheduleMedicineNotification(medicine, dayReminder, nightSettings, true);
    expect(triggerCalls().some(call => isNightRepeatNotificationId(call.id))).toBe(false);
  });

  it('Gece Modu kapaliyken gece saatindeki doz icin yineleme kurmaz', async () => {
    await scheduleMedicineNotification(
      medicine,
      nightReminder,
      { ...nightSettings, quietHoursEnabled: false },
      true
    );
    expect(triggerCalls().some(call => isNightRepeatNotificationId(call.id))).toBe(false);
  });
});

describe('gece yinelemelerinin iptali', () => {
  it('ana alarm iptal edilince yinelemeler de iptal edilir', async () => {
    await cancelNotification('alarm-med-1-rt-night', {
      medicineId: 'med-1',
      reminderTimeId: 'rt-night',
    });
    const ids = mocked.cancelNotification.mock.calls.map(call => call[0]);
    for (let index = 1; index <= MAX_NIGHT_REPEATS; index++) {
      expect(ids).toContain(`repeat-med-1-rt-night-${index}`);
    }
  });

  it('yinelemenin kendisi iptal edilince ana alarma dokunulmaz', async () => {
    await cancelNotification('repeat-med-1-rt-night-1');
    expect(mocked.cancelNotification.mock.calls.map(call => call[0])).toEqual([
      'repeat-med-1-rt-night-1',
    ]);
    expect(mockCancelNativeAlarm).not.toHaveBeenCalled();
  });
});

describe('ensureUpcomingAlarms — eksik gece yinelemeleri', () => {
  const state = (reminderTime: ReminderTime) => ({
    medicines: [medicine],
    reminderTimes: [reminderTime],
    medicineLogs: [],
    settings: nightSettings,
  });
  const pendingMain = (reminderTime: ReminderTime, date: Date) => {
    const mainId = `alarm-med-1-${reminderTime.id}`;
    // Yedek zaten kurulu: yalnizca yineleme eksigi sinansin.
    mocked.getTriggerNotificationIds.mockResolvedValue([
      mainId,
      `backup-med-1-${reminderTime.id}-20261113`,
    ]);
    mocked.getTriggerNotifications.mockResolvedValue([
      { notification: { id: mainId }, trigger: { timestamp: date.getTime() } },
    ]);
  };

  it('ana alarmi bekleyen gece dozunun yinelemelerini tamamlar, ana alarma dokunmaz', async () => {
    pendingMain(nightReminder, NIGHT_DOSE);

    await ensureUpcomingAlarms(state(nightReminder), 'test', NOW);

    expect(triggerCalls().map(call => call.id)).toEqual([
      'repeat-med-1-rt-night-1',
      'repeat-med-1-rt-night-2',
      'repeat-med-1-rt-night-3',
    ]);
    expect(mocked.cancelNotification).not.toHaveBeenCalled();
  });

  it('yinelemeler zaten kuruluysa ya da doz gunduzse hicbir sey kurmaz', async () => {
    pendingMain(nightReminder, NIGHT_DOSE);
    mocked.getTriggerNotificationIds.mockResolvedValue([
      'alarm-med-1-rt-night',
      'backup-med-1-rt-night-20261113',
      'repeat-med-1-rt-night-1',
    ]);
    await ensureUpcomingAlarms(state(nightReminder), 'test', NOW);
    expect(mocked.createTriggerNotification).not.toHaveBeenCalled();

    pendingMain(dayReminder, new Date(2026, 10, 12, 21, 0, 0));
    await ensureUpcomingAlarms(state(dayReminder), 'test', NOW);
    expect(mocked.createTriggerNotification).not.toHaveBeenCalled();
  });
});

// Erteleme o gecenin yinelemelerini iptal eder; kendi yinelemesi olmazsa doz tek kısa sesle kaçar.
describe('scheduleSnoozeNotification — Gece Modu içinde çalacak erteleme', () => {
  const RING = new Date(2026, 10, 12, 23, 40, 0);
  const target = { medicineId: 'med-1', reminderTimeId: 'rt-night' };
  const snoozeRepeatIds = [1, 2, 3].map(index => `repeat-med-1-rt-night-snooze-${index}`);
  const snooze = (settings = nightSettings, triggerTime = RING) =>
    scheduleSnoozeNotification({
      medicine,
      reminderTime: nightReminder,
      snoozeId: 's1',
      originalScheduledTime: '2026-11-12T23:30:00',
      snoozeCount: 1,
      settings,
      triggerTime,
    });
  const repeats = () => triggerCalls().filter(call => isNightRepeatNotificationId(call.id));

  it('erteleme ayarındaki süre ve sayı kadar yinelenir, karar aynı doza yazılır', async () => {
    await snooze();

    expect(repeats().map(call => call.id)).toEqual(snoozeRepeatIds);
    expect(repeats().map(call => (call.timestamp - RING.getTime()) / MINUTE)).toEqual([5, 10, 15]);

    const main = triggerCalls().find(call => call.id === 'snooze-med-1-rt-night-s1');
    expect(main?.timestamp).toBe(RING.getTime());
    expect(main?.config.android.timeoutAfter).toBeUndefined();
    for (const repeat of repeats()) {
      expect(repeat.config.data).toEqual({ ...main?.config.data, isNightRepeat: 'true' });
      expect(repeat.config.android).toEqual({
        ...main?.config.android,
        timeoutAfter: 5 * MINUTE,
      });
      expect(repeat.config.android.fullScreenAction).toBeUndefined();
    }
    expect(mockScheduleNativeAlarm).not.toHaveBeenCalled();
  });

  it('ad gizliyken yinelemelerde de ilaç adı ve dozu yazılmaz', async () => {
    await snooze({ ...nightSettings, hideMedicineNameInReminders: true });
    expect(repeats()).toHaveLength(3);
    expect(JSON.stringify(triggerCalls())).not.toMatch(/Aspirin|500mg/);
  });

  it.each([
    ['gündüz çalacaksa', {}, new Date(2026, 10, 12, 21, 0, 0)],
    ['Gece Modu kapalıysa', { quietHoursEnabled: false }, RING],
    ['tam ekran alarm ayarı kapalıysa', { fullScreenAlarmEnabled: false }, RING],
  ])('%s yinelenmez', async (_name, overrides, triggerTime) => {
    await snooze({ ...nightSettings, ...overrides }, triggerTime);
    expect(repeats()).toEqual([]);
  });

  it('yeniden ertelenince eski yinelemeler yenileri kurulmadan önce iptal edilir', async () => {
    await snooze();
    const cancelOrders = mocked.cancelNotification.mock.calls.flatMap(([id], index) =>
      String(id).startsWith('repeat-med-1-rt-night-snooze-')
        ? [mocked.cancelNotification.mock.invocationCallOrder[index]]
        : []
    );
    expect(cancelOrders).toHaveLength(MAX_NIGHT_REPEATS);
    expect(Math.max(...cancelOrders)).toBeLessThan(
      mocked.createTriggerNotification.mock.invocationCallOrder[0]
    );
  });

  it('erteleme iptal edilince yalnız kendi yinelemeleri iptal edilir', async () => {
    await cancelNotification('snooze-med-1-rt-night-s1', target);
    const ids = mocked.cancelNotification.mock.calls.map(call => call[0]);
    expect(ids).toEqual(expect.arrayContaining(snoozeRepeatIds));
    expect(ids).not.toContain('repeat-med-1-rt-night-1');
  });

  // Erteleme kurulur kurulmaz ana alarm ertesi güne yeniden kurulur; o iptal ertelemeye dokunmamalı.
  it('ana alarm iptal edilince ertelemenin yinelemeleri kalır', async () => {
    await cancelNotification('alarm-med-1-rt-night', target);
    const ids = mocked.cancelNotification.mock.calls.map(call => String(call[0]));
    expect(ids.filter(id => id.includes('-snooze-'))).toEqual([]);
  });

  it('ilacın bildirimleri silinince, erteleme çalmış olsa bile bekleyen yinelemeler gider', async () => {
    mocked.getTriggerNotificationIds.mockResolvedValue([snoozeRepeatIds[2]]);
    await cancelMedicineNotifications('med-1');
    expect(mocked.cancelNotification.mock.calls.map(call => call[0])).toContain(snoozeRepeatIds[2]);
  });
});
