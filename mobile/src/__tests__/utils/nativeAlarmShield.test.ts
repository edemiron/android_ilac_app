/**
 * Native Alarm Shield (Demir Kubbe) Bridge Tests
 */

jest.mock('react-native', () => ({
  NativeModules: {},
}));

jest.mock('../../utils/logger', () => ({
  createScopedLogger: () => ({
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  }),
}));

import { NativeModules } from 'react-native';
import {
  stopNativeAlarm,
  isAlarmServiceRunning,
  triggerTestAlarm,
  checkAllAlarmPermissions,
  scheduleNativeAlarm,
  ALARM_KIND_MAIN,
  ALARM_KIND_SNOOZE,
} from '../../utils/notifications/nativeAlarm';

describe('Native Alarm Shield (Demir Kubbe) Bridge', () => {
  beforeEach(() => {
    NativeModules.AlarmModule = undefined;
    jest.clearAllMocks();
  });

  describe('stopNativeAlarm', () => {
    it('returns false when AlarmModule is unavailable', async () => {
      const res = await stopNativeAlarm();
      expect(res).toBe(false);
    });

    it('returns true when native module stops service', async () => {
      NativeModules.AlarmModule = {
        stopNativeAlarm: jest.fn().mockResolvedValue(true),
      };
      const res = await stopNativeAlarm();
      expect(res).toBe(true);
      expect(NativeModules.AlarmModule.stopNativeAlarm).toHaveBeenCalledTimes(1);
    });

    it('handles exception and returns false', async () => {
      NativeModules.AlarmModule = {
        stopNativeAlarm: jest.fn().mockRejectedValue(new Error('Service error')),
      };
      const res = await stopNativeAlarm();
      expect(res).toBe(false);
    });
  });

  describe('isAlarmServiceRunning', () => {
    it('returns false when AlarmModule is unavailable', async () => {
      const res = await isAlarmServiceRunning();
      expect(res).toBe(false);
    });

    it('returns status from native module', async () => {
      NativeModules.AlarmModule = {
        isAlarmServiceRunning: jest.fn().mockResolvedValue(true),
      };
      const res = await isAlarmServiceRunning();
      expect(res).toBe(true);
    });
  });

  describe('triggerTestAlarm', () => {
    it('returns false when AlarmModule is unavailable', async () => {
      const res = await triggerTestAlarm(5);
      expect(res).toBe(false);
    });

    it('calls native triggerTestAlarm with seconds', async () => {
      NativeModules.AlarmModule = {
        triggerTestAlarm: jest.fn().mockResolvedValue(true),
      };
      const res = await triggerTestAlarm(10);
      expect(res).toBe(true);
      expect(NativeModules.AlarmModule.triggerTestAlarm).toHaveBeenCalledWith(10);
    });
  });

  describe('checkAllAlarmPermissions', () => {
    it('returns null when AlarmModule is unavailable', async () => {
      const res = await checkAllAlarmPermissions();
      expect(res).toBeNull();
    });

    it('returns permissions map from native module', async () => {
      const mockPerms = {
        canScheduleExactAlarms: true,
        canUseFullScreenIntent: true,
        isIgnoringBatteryOptimizations: true,
        areNotificationsEnabled: true,
        isAlarmServiceRunning: false,
      };
      NativeModules.AlarmModule = {
        checkAllAlarmPermissions: jest.fn().mockResolvedValue(mockPerms),
      };
      const res = await checkAllAlarmPermissions();
      expect(res).toEqual(mockPerms);
    });
  });

  describe('scheduleNativeAlarm with details', () => {
    it('calls scheduleNativeAlarmWithDetails when details are passed and supported', async () => {
      const mockScheduleWithDetails = jest.fn().mockResolvedValue(true);
      NativeModules.AlarmModule = {
        scheduleNativeAlarmWithDetails: mockScheduleWithDetails,
      };

      const res = await scheduleNativeAlarm(
        1700000000000,
        { medicineId: 'med-1', reminderTimeId: 'rem-1' },
        ALARM_KIND_MAIN,
        {
          medicineName: 'Aspirin',
          dosage: '100 mg',
          soundName: 'soft_chime',
        }
      );

      expect(res).toBe(true);
      expect(mockScheduleWithDetails).toHaveBeenCalledWith(
        1700000000000,
        'med-1',
        'rem-1',
        ALARM_KIND_MAIN,
        'Aspirin',
        '100 mg',
        'soft_chime'
      );
    });

    it('falls back to standard scheduleNativeAlarm when details are not passed', async () => {
      const mockSchedule = jest.fn().mockResolvedValue(true);
      NativeModules.AlarmModule = {
        scheduleNativeAlarm: mockSchedule,
      };

      const res = await scheduleNativeAlarm(
        1700000000000,
        { medicineId: 'med-1', reminderTimeId: 'rem-1' },
        ALARM_KIND_SNOOZE
      );

      expect(res).toBe(true);
      expect(mockSchedule).toHaveBeenCalledWith(
        1700000000000,
        'med-1',
        'rem-1',
        ALARM_KIND_SNOOZE
      );
    });
  });
});
