/**
 * Yedek alarmlar — JS hic calismasa da zincir kopmasin.
 * Gerekce: src/utils/notifications/backupAlarms.ts dosya basi.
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
import {
  BACKUP_ALARM_COUNT,
  cancelBackupAlarms,
  resolveBackupTriggerDates,
} from '../../utils/notifications/backupAlarms';
import {
  cancelMedicineNotifications,
  cancelNotification,
  collectReminderTimeIds,
} from '../../utils/notifications/cancel';
import {
  belongsToMedicine,
  getAlarmNotificationId,
  getBackupAlarmNotificationId,
  isAlarmNotificationId,
  isBackupAlarmFor,
  isBackupAlarmNotificationId,
} from '../../utils/notifications/ids';
import { scheduleMedicineNotification } from '../../utils/notifications/schedule';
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

const reminderTime = {
  id: 'rt-1',
  medicineId: 'med-1',
  time: '08:00',
  isEnabled: true,
} as unknown as ReminderTime;

const MAIN_TRIGGER = new Date(2026, 10, 12, 8, 0, 0); // 12 Kasim 2026 08:00 yerel

beforeEach(() => {
  jest.clearAllMocks();
  mocked.getTriggerNotificationIds.mockResolvedValue([]);
  mocked.getDisplayedNotifications.mockResolvedValue([]);
});

describe('yedek alarm kimlikleri', () => {
  it('yerel gune bagli kimlik uretir ve `alarm-` onekini tasimaz', () => {
    const id = getBackupAlarmNotificationId('med-1', 'rt-1', new Date(2026, 0, 5, 8, 0));
    expect(id).toBe('backup-med-1-rt-1-20260105');
    expect(isBackupAlarmNotificationId(id)).toBe(true);
    expect(isAlarmNotificationId(id)).toBe(false);
    expect(belongsToMedicine(id, 'med-1')).toBe(true);
    expect(belongsToMedicine(id, 'med-2')).toBe(false);
  });

  it('baska bir hatirlatmanin yedegini bu hatirlatmaya saymaz', () => {
    expect(isBackupAlarmFor('backup-med-1-rt-1-20260105', 'med-1', 'rt-1')).toBe(true);
    // `rt-1`, `rt-1-b` kimliginin onekidir; kuyruk uzunlugu ayirt eder.
    expect(isBackupAlarmFor('backup-med-1-rt-1-b-20260105', 'med-1', 'rt-1')).toBe(false);
    expect(isBackupAlarmFor('alarm-med-1-rt-1', 'med-1', 'rt-1')).toBe(false);
    expect(isBackupAlarmFor(undefined, 'med-1', 'rt-1')).toBe(false);
  });
});

describe('resolveBackupTriggerDates', () => {
  it('ana alarmdan SONRAKI gunleri ayni saatte verir', () => {
    const dates = resolveBackupTriggerDates(medicine, reminderTime, MAIN_TRIGGER);
    expect(dates).toHaveLength(BACKUP_ALARM_COUNT);
    dates.forEach((date, index) => {
      expect(date.getDate()).toBe(13 + index);
      expect(date.getHours()).toBe(8);
      expect(date.getMinutes()).toBe(0);
      expect(date.getTime()).toBeGreaterThan(MAIN_TRIGGER.getTime());
    });
  });

  it('tedavi bitis tarihinden sonrasina yedek kurmaz', () => {
    const ending = { ...medicine, endDate: '2026-11-13T12:00:00' } as Medicine;
    const dates = resolveBackupTriggerDates(ending, reminderTime, MAIN_TRIGGER);
    expect(dates).toHaveLength(1);
    expect(dates[0].getDate()).toBe(13);
  });
});

describe('scheduleMedicineNotification', () => {
  it('ana alarmla birlikte yedekleri kurar; her yedegin kendi native yuvasi vardir', async () => {
    await scheduleMedicineNotification(
      medicine,
      reminderTime,
      createDefaultUserSettings({ fullScreenAlarmEnabled: true, alarmModeEnabled: true }),
      true
    );

    const calls = mocked.createTriggerNotification.mock.calls;
    expect(calls).toHaveLength(1 + BACKUP_ALARM_COUNT);

    const [mainConfig, mainTrigger] = calls[0];
    expect(mainConfig.id).toBe(getAlarmNotificationId('med-1', 'rt-1'));
    expect(mainConfig.data.isBackup).toBeUndefined();

    const seenIds = new Set<string>([mainConfig.id]);
    let previous = mainTrigger.timestamp as number;
    for (const [config, trigger] of calls.slice(1)) {
      expect(isBackupAlarmFor(config.id, 'med-1', 'rt-1')).toBe(true);
      expect(seenIds.has(config.id)).toBe(false);
      seenIds.add(config.id);
      expect(config.data.isBackup).toBe('true');
      expect(config.data.medicineId).toBe('med-1');
      expect(config.data.reminderTimeId).toBe('rt-1');
      // Yedegin kendi zamani: doz kaydi dogru gune yazilsin.
      expect(new Date(config.data.scheduledTime).getTime()).toBe(trigger.timestamp);
      expect(trigger.timestamp).toBeGreaterThan(previous);
      previous = trigger.timestamp;
      // Yedek de tam bir alarmdir.
      expect(config.android.actions).toEqual(mainConfig.android.actions);
      expect(config.android.channelId).toBe(mainConfig.android.channelId);
    }

    // Tam ekranda bildirim sessizdir; sesi native servis calar. Her yedek
    // kendi yuvasinda (requestCode) ve KENDI zamaninda kurulur.
    const nativeCalls = mockScheduleNativeAlarm.mock.calls;
    expect(nativeCalls.map(call => call[3])).toEqual(['main', 'backup1', 'backup2', 'backup3']);
    calls.forEach(([, trigger], index) => {
      expect(nativeCalls[index][0]).toBe(trigger.timestamp);
    });
  });

  it('tam ekran alarm kapaliyken yedekler icin de native alarm kurulmaz', async () => {
    await scheduleMedicineNotification(
      medicine,
      reminderTime,
      createDefaultUserSettings({ fullScreenAlarmEnabled: false }),
      true
    );

    expect(mocked.createTriggerNotification).toHaveBeenCalledTimes(1 + BACKUP_ALARM_COUNT);
    expect(mockScheduleNativeAlarm).not.toHaveBeenCalled();
  });

  it('yedek kurulumu basarisiz olsa da ana alarm kurulmus sayilir', async () => {
    mocked.createTriggerNotification
      .mockResolvedValueOnce('main-id')
      .mockRejectedValueOnce(new Error('alarm limiti'));

    const result = await scheduleMedicineNotification(medicine, reminderTime, true, true);

    expect(result).toBe('main-id');
  });
});

describe('iptal', () => {
  it('cancelBackupAlarms yalniz bu hatirlatmanin bekleyen ve gosterilen yedeklerini iptal eder', async () => {
    mocked.getTriggerNotificationIds.mockResolvedValue([
      'alarm-med-1-rt-1',
      'backup-med-1-rt-1-20261113',
      'backup-med-1-rt-2-20261113',
      'backup-med-2-rt-1-20261113',
    ]);
    mocked.getDisplayedNotifications.mockResolvedValue([
      { notification: { id: 'backup-med-1-rt-1-20261112' } },
      { notification: { id: 'alarm-med-1-rt-1' } },
    ]);

    const cancelled = await cancelBackupAlarms('med-1', 'rt-1');

    expect(cancelled).toBe(2);
    const ids = mocked.cancelNotification.mock.calls.map(call => call[0]).sort();
    expect(ids).toEqual(['backup-med-1-rt-1-20261112', 'backup-med-1-rt-1-20261113']);
  });

  it('ana alarm iptal edilince yedekleri de gider', async () => {
    mocked.getTriggerNotificationIds.mockResolvedValue(['backup-med-1-rt-1-20261113']);

    await cancelNotification('alarm-med-1-rt-1', { medicineId: 'med-1', reminderTimeId: 'rt-1' });

    // Gece yinelemeleri de ana alarmin golgesidir; onlar kendi testinde
    // (notifications.nightRepeats.test.ts) sinanir.
    const ids = mocked.cancelNotification.mock.calls
      .map(call => call[0] as string)
      .filter(id => !id.startsWith('repeat-'));
    expect(ids).toEqual(['alarm-med-1-rt-1', 'backup-med-1-rt-1-20261113']);
    // Native yuvalar: ana + uc yedek; erteleme yuvasina dokunulmaz.
    const kinds = mockCancelNativeAlarm.mock.calls.map(call => call[2]).sort();
    expect(kinds).toEqual(['backup1', 'backup2', 'backup3', 'main']);
  });

  it('erteleme iptali yedeklere dokunmaz', async () => {
    mocked.getTriggerNotificationIds.mockResolvedValue(['backup-med-1-rt-1-20261113']);

    await cancelNotification('snooze-med-1-rt-1-s1', {
      medicineId: 'med-1',
      reminderTimeId: 'rt-1',
    });

    const ids = mocked.cancelNotification.mock.calls.map(call => call[0]);
    expect(ids[0]).toBe('snooze-med-1-rt-1-s1');
    expect(ids.filter(id => /^(backup|alarm)-/.test(id))).toEqual([]);
  });

  it('collectReminderTimeIds ana ve yedek kimliklerinden hatirlatmalari cikarir', () => {
    expect(
      collectReminderTimeIds(
        [
          'alarm-med-1-rt-1',
          'backup-med-1-rt-1-20261113',
          'backup-med-1-rt-2-20261113',
          'alarm-med-2-rt-9',
          'snooze-med-1-rt-1-s1',
        ],
        'med-1'
      ).sort()
    ).toEqual(['rt-1', 'rt-2']);
  });

  it('ilac silinince native alarmlar da iptal edilir (store kimlikleri cozemese bile)', async () => {
    mocked.getTriggerNotificationIds.mockResolvedValue([
      'alarm-med-1-rt-1',
      'backup-med-1-rt-1-20261113',
      'backup-med-1-rt-2-20261113',
      'alarm-med-2-rt-9',
    ]);

    await cancelMedicineNotifications('med-1');

    const nativeCancels = mockCancelNativeAlarm.mock.calls.map(call => call.slice(0, 3).join('|'));
    for (const reminderTimeId of ['rt-1', 'rt-2']) {
      for (const kind of ['main', 'backup1', 'backup2', 'backup3']) {
        expect(nativeCancels).toContain(`med-1|${reminderTimeId}|${kind}`);
      }
    }
    expect(nativeCancels.some(entry => entry.startsWith('med-2|'))).toBe(false);
    const notifeeCancels = mocked.cancelNotification.mock.calls.map(call => call[0]);
    expect(notifeeCancels).toContain('backup-med-1-rt-2-20261113');
    expect(notifeeCancels).not.toContain('alarm-med-2-rt-9');
  });
});

describe('secili alarm melodisi', () => {
  it('ekle/duzenle yolu TUM ayarlari gecirir: native alarm secili melodiyi tasir', async () => {
    const mockWithDetails = jest.fn().mockResolvedValue(true);
    const { NativeModules } = require('react-native');
    NativeModules.AlarmModule.scheduleNativeAlarmWithDetails = mockWithDetails;

    await scheduleMedicineNotification(
      medicine,
      reminderTime,
      createDefaultUserSettings({
        fullScreenAlarmEnabled: true,
        alarmModeEnabled: true,
        alarmSound: 'urgent_alert',
      }),
      true
    );

    expect(mockWithDetails).toHaveBeenCalledTimes(1 + BACKUP_ALARM_COUNT);
    for (const call of mockWithDetails.mock.calls) {
      expect(call[6]).toBe('urgent_alert');
    }
    delete NativeModules.AlarmModule.scheduleNativeAlarmWithDetails;
  });
});
