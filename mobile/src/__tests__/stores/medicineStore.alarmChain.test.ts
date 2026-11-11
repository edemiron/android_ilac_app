/**
 * Alarm zinciri — store duzeyi.
 *
 * Bir doz cozumlendiginde (alindi / atlandi / kacirildi) store, o
 * hatirlatmanin bir SONRAKI calmasini kurmalidir. Bu yol bildirimdeki "Aldim"
 * dugmesinin (on plan + arka plan) ve yanitsiz kalan alarmin gectigi yoldur;
 * eskiden yalnizca iptal ediyor, yeniden kurmuyordu.
 */

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

jest.mock('../../services/widgetService', () => ({
  updateWidgetData: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('react-native/Libraries/BatchedBridge/NativeModules', () => ({
  WidgetDataModule: { updateData: jest.fn().mockResolvedValue(undefined) },
}));

jest.mock('../../utils/logger', () => ({
  createScopedLogger: () => ({
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  }),
}));

jest.mock('../../services/firestoreSync', () => ({
  uploadAllDataToCloud: jest.fn().mockResolvedValue(undefined),
  downloadAllDataFromCloud: jest.fn().mockResolvedValue(null),
  saveMedicineToCloud: jest.fn().mockResolvedValue(undefined),
  deleteMedicineFromCloud: jest.fn().mockResolvedValue(undefined),
  saveMedicineLogToCloud: jest.fn().mockResolvedValue(undefined),
  syncSettingsToCloud: jest.fn().mockResolvedValue(undefined),
  syncDeletionsToCloud: jest.fn().mockResolvedValue(undefined),
}));

const mockSchedule = jest.fn();
const mockCancel = jest.fn();
const callOrder: string[] = [];

jest.mock('../../utils/notifications', () => ({
  ...jest.requireActual('../../utils/notifications'),
  scheduleMedicineNotification: (...args: unknown[]) => mockSchedule(...args),
  cancelNotification: (...args: unknown[]) => mockCancel(...args),
  cancelMedicineNotifications: jest.fn().mockResolvedValue(undefined),
  cancelAllNotifications: jest.fn().mockResolvedValue(undefined),
}));

import { useMedicineStore, whenNotificationWorkSettled } from '../../stores/medicineStore';
import { createDefaultUserSettings } from '../../utils/defaultSettings';
import { getAlarmNotificationId } from '../../utils/notifications/ids';
import type { Medicine, ReminderTime } from '../../types';

function localStamp(date: Date, time: string): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}T${time}:00`;
}

const medicine: Medicine = {
  id: 'med-1',
  name: 'Parol',
  dosage: '500mg',
  frequency: 1,
  color: '#0D9488',
  isActive: true,
  startDate: '2026-01-01T00:00:00.000Z',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};
const reminderTime: ReminderTime = {
  id: 'rt-1',
  medicineId: 'med-1',
  time: '00:01',
  isEnabled: true,
};
const settings = createDefaultUserSettings({ quietHoursEnabled: true, alarmSound: 'alarm' });

/** Bugun 00:01 — her zaman gecmiste, "gelecek doz" korumasina takilmaz. */
const todaysDose = () => localStamp(new Date(), '00:01');

beforeEach(async () => {
  await whenNotificationWorkSettled();
  jest.clearAllMocks();
  callOrder.length = 0;
  mockCancel.mockImplementation(async () => {
    // Iptal bilerek GEC biter: kurulumun iptali BEKLEDIGINI kanitlamak icin.
    await new Promise(resolve => setTimeout(resolve, 5));
    callOrder.push('cancel');
  });
  mockSchedule.mockImplementation(async () => {
    callOrder.push('schedule');
    return 'scheduled-id';
  });
  useMedicineStore.setState({
    userId: null,
    medicines: [medicine],
    reminderTimes: [reminderTime],
    medicineLogs: [],
    snoozes: [],
    settings,
  });
});

describe('alarm zinciri — doz cozumlemesi sonraki calmayi kurar', () => {
  it('logMedicineTaken: iptalden SONRA sonraki alarmi kullanici ayarlariyla kurar', async () => {
    useMedicineStore.getState().logMedicineTaken('rt-1', todaysDose(), 'med-1');
    await whenNotificationWorkSettled();

    expect(mockCancel).toHaveBeenCalledWith(getAlarmNotificationId('med-1', 'rt-1'), {
      medicineId: 'med-1',
      reminderTimeId: 'rt-1',
    });
    expect(mockSchedule).toHaveBeenCalledTimes(1);
    const [scheduledMedicine, scheduledReminder, passedSettings, bypassBuffer, forceNextDay] =
      mockSchedule.mock.calls[0];
    expect(scheduledMedicine.id).toBe('med-1');
    expect(scheduledReminder.id).toBe('rt-1');
    expect(passedSettings).toEqual(settings);
    expect(bypassBuffer).toBe(false);
    // Bugunun dozu cozumlendi -> sonraki calma yarin.
    expect(forceNextDay).toBe(true);
    expect(callOrder).toEqual(['cancel', 'schedule']);
  });

  it('logMedicineSkipped sonraki alarmi kurar', async () => {
    useMedicineStore.getState().logMedicineSkipped('rt-1', todaysDose(), 'med-1');
    await whenNotificationWorkSettled();

    expect(mockSchedule).toHaveBeenCalledTimes(1);
    expect(mockSchedule.mock.calls[0][4]).toBe(true);
  });

  it('logMedicineMissed (yanitsiz kalan alarm) sonraki alarmi kurar', async () => {
    useMedicineStore.getState().logMedicineMissed('rt-1', todaysDose(), 'med-1');
    await whenNotificationWorkSettled();

    expect(mockSchedule).toHaveBeenCalledTimes(1);
  });

  it('gecmis bir gunun dozu isaretlenince bugunun dozu ATLANMAZ', async () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    useMedicineStore.getState().logMedicineTaken('rt-1', localStamp(yesterday, '00:01'), 'med-1');
    await whenNotificationWorkSettled();

    expect(mockSchedule).toHaveBeenCalledTimes(1);
    expect(mockSchedule.mock.calls[0][4]).toBe(false);
  });

  it('pasif ilac icin yeniden kurmaz', async () => {
    useMedicineStore.setState({ medicines: [{ ...medicine, isActive: false }] });

    useMedicineStore.getState().logMedicineTaken('rt-1', todaysDose(), 'med-1');
    await whenNotificationWorkSettled();

    expect(mockSchedule).not.toHaveBeenCalled();
  });

  it('kapali hatirlatma icin yeniden kurmaz', async () => {
    useMedicineStore.setState({ reminderTimes: [{ ...reminderTime, isEnabled: false }] });

    useMedicineStore.getState().logMedicineTaken('rt-1', todaysDose(), 'med-1');
    await whenNotificationWorkSettled();

    expect(mockSchedule).not.toHaveBeenCalled();
  });

  it('kurulum hatasi zinciri kirmaz: sonraki cozumleme yine calisir', async () => {
    mockSchedule.mockRejectedValueOnce(new Error('native hata'));

    useMedicineStore.getState().logMedicineSkipped('rt-1', todaysDose(), 'med-1');
    await expect(whenNotificationWorkSettled()).resolves.toBeUndefined();

    useMedicineStore.setState({ medicineLogs: [] });
    useMedicineStore.getState().logMedicineTaken('rt-1', todaysDose(), 'med-1');
    await whenNotificationWorkSettled();

    expect(mockSchedule).toHaveBeenCalledTimes(2);
  });
});
