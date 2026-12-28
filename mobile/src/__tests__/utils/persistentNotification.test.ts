/**
 * persistentNotification tests — Sprint 7
 * notifee mock'lu.
 */

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

jest.mock('react-native', () => ({
  Platform: { OS: 'android', Version: 33 },
}));

jest.mock('@notifee/react-native', () => ({
  __esModule: true,
  default: {
    createChannel: jest.fn().mockResolvedValue('channel-id'),
    displayNotification: jest.fn().mockResolvedValue('notif-id'),
    cancelDisplayedNotification: jest.fn().mockResolvedValue(undefined),
    getDisplayedNotifications: jest.fn().mockResolvedValue([]),
  },
  TriggerType: { TIMESTAMP: 0 },
  AndroidImportance: { HIGH: 4 },
  AndroidVisibility: { PUBLIC: 1 },
  AndroidCategory: { ALARM: 'alarm' },
  AndroidStyle: { BIGTEXT: 'bigtext' },
  AndroidBadgeIconType: { LARGE: 'large' },
  AndroidGroupAlertBehavior: { CHILDREN: 'children' },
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
import type { Medicine, MedicineLog, ReminderTime } from '../../types';
import {
  checkAndShowPersistentNotifications,
  createPersistentNotificationChannel,
  dismissAllPersistentNotifications,
} from '../../utils/persistentNotification';

describe('persistentNotification', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createPersistentNotificationChannel', () => {
    it('creates channel on Android', async () => {
      await createPersistentNotificationChannel();
      // On Android, notifee.createChannel should be called
      expect(notifee.createChannel).toHaveBeenCalled();
    });

    it('does not throw', async () => {
      await expect(createPersistentNotificationChannel()).resolves.not.toThrow();
    });
  });

  describe('checkAndShowPersistentNotifications — gece yarısı', () => {
    const medicine = {
      id: 'm1',
      name: 'Deneme',
      dosage: '1 tablet',
      isActive: true,
      startDate: '2026-11-01',
    } as Medicine;
    const reminder = { id: 'r1', medicineId: 'm1', time: '23:59', isEnabled: true } as ReminderTime;
    const check = (now: Date, logs: Partial<MedicineLog>[] = [], med = medicine) => {
      jest.setSystemTime(now);
      return checkAndShowPersistentNotifications([med], [reminder], logs as MedicineLog[]);
    };

    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    it('alınmamış 23:59 dozu gece yarısından sonra da dünün zamanıyla gösterilir', async () => {
      await check(new Date(2026, 10, 13, 0, 30));
      const shown = (notifee.displayNotification as jest.Mock).mock.calls;
      expect(shown).toHaveLength(1);
      expect(new Date(shown[0][0].data.scheduledTime)).toEqual(new Date(2026, 10, 12, 23, 59));
    });

    it('dünkü doz kayıtlıysa ya da 2 saati geçtiyse gösterilmez', async () => {
      const log = { medicineId: 'm1', reminderTimeId: 'r1', status: 'taken' as const };
      await check(new Date(2026, 10, 13, 0, 30), [
        { ...log, scheduledTime: '2026-11-12T23:59:00' },
      ]);
      await check(new Date(2026, 10, 13, 2, 0));
      expect(notifee.displayNotification).not.toHaveBeenCalled();
    });

    it('ilaç dün için planlı değilse gösterilmez', async () => {
      await check(new Date(2026, 10, 13, 0, 30), [], { ...medicine, startDate: '2026-11-13' });
      expect(notifee.displayNotification).not.toHaveBeenCalled();
    });
  });

  describe('dismissAllPersistentNotifications', () => {
    it('does not throw when no notifications are displayed', async () => {
      (notifee.getDisplayedNotifications as jest.Mock).mockResolvedValueOnce([]);
      await expect(dismissAllPersistentNotifications()).resolves.not.toThrow();
    });

    it('cancels persistent notifications', async () => {
      (notifee.getDisplayedNotifications as jest.Mock).mockResolvedValueOnce([
        { id: 'persistent-1', notification: { data: {} } },
        { id: 'persistent-2', notification: { data: { isPersistent: 'true' } } },
        { id: 'other-id', notification: { data: {} } },
      ]);
      await dismissAllPersistentNotifications();
      expect(notifee.cancelDisplayedNotification).toHaveBeenCalledWith('persistent-1');
      expect(notifee.cancelDisplayedNotification).toHaveBeenCalledWith('persistent-2');
      expect(notifee.cancelDisplayedNotification).not.toHaveBeenCalledWith('other-id');
    });

    it('does not throw when getDisplayedNotifications fails', async () => {
      (notifee.getDisplayedNotifications as jest.Mock).mockRejectedValueOnce(new Error('Failed'));
      await expect(dismissAllPersistentNotifications()).resolves.not.toThrow();
    });
  });
});
