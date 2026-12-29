/**
 * Ertelenen doz: erteleme çalıp yanıt süresi dolmadan "kaçırıldı" yazılmaz ve bakıcıya haber gitmez.
 * Bayat erteleme temizliği (her bulut eşitlemesinde çalışır) bu süreyi kısaltmamalıdır.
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
const mockNotifyCaregivers = jest.fn((..._args: unknown[]) => Promise.resolve());
jest.mock('../../services/caregiverNotificationService', () => ({
  notifyCaregiversAboutMedicineStatus: (...args: unknown[]) => mockNotifyCaregivers(...args),
}));
const mockCancel = jest.fn((..._args: unknown[]) => Promise.resolve());
jest.mock('../../utils/notifications', () => ({
  ...jest.requireActual('../../utils/notifications'),
  cancelNotification: (...args: unknown[]) => mockCancel(...args),
}));

import { useMedicineStore } from '../../stores/medicineStore';
import type { Medicine, ReminderTime } from '../../types';

const at = (hours: number, minutes: number) => new Date(2026, 11, 25, hours, minutes);

const medicine: Medicine = {
  id: 'med-1',
  name: 'Parol',
  dosage: '500mg',
  frequency: 1,
  color: '#0D9488',
  isActive: true,
  startDate: '2026-12-25T00:00:00',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};
const reminder: ReminderTime = {
  id: 'rt-1',
  medicineId: 'med-1',
  time: '08:00',
  isEnabled: true,
};

/** Uygulama `now` anında öne geliyor: önce eşitlemenin temizliği, sonra kaçan doz hesabı. */
async function openAppAt(now: Date) {
  jest.setSystemTime(now);
  const store = useMedicineStore.getState();
  await store.cleanupStaleSnoozes();
  store.markMissedReminders();
  await jest.advanceTimersByTimeAsync(0);
  return useMedicineStore.getState().medicineLogs;
}

describe('ertelenen doz ve kaçan doz hesabı', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: at(8, 45) });
    jest.clearAllMocks();
    useMedicineStore.setState({
      userId: 'user-1',
      medicines: [medicine],
      reminderTimes: [reminder],
      medicineLogs: [],
      snoozes: [],
      doseSnoozeCounts: {},
    });
    // 08:45'te 20 dakika ertelendi: 09:05'te çalacak, yanıt süresi 10:05'te dolacak.
    useMedicineStore
      .getState()
      .createSnooze('med-1', 'rt-1', '2026-12-25T08:00:00', at(9, 5), 'snooze-med-1-rt-1-s1', 's1');
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('erteleme çalmadan uygulama açılırsa kayıt yazılmaz, bakıcıya haber gitmez', async () => {
    expect(await openAppAt(at(9, 2))).toEqual([]);
    expect(mockNotifyCaregivers).not.toHaveBeenCalled();
  });

  it('erteleme çaldıktan sonra temizlik çalışsa da yanıt süresi korunur', async () => {
    expect(await openAppAt(at(9, 12))).toEqual([]);
    expect(await openAppAt(at(10, 4))).toEqual([]);
    expect(mockNotifyCaregivers).not.toHaveBeenCalled();
  });

  it('süre dolunca doz bir kez kaçırıldı yazılır, bakıcıya bir kez haber gider, kayıt temizlenir', async () => {
    await openAppAt(at(9, 12));
    const logs = await openAppAt(at(10, 5));
    await openAppAt(at(10, 6));

    expect(logs).toEqual([
      expect.objectContaining({ status: 'missed', scheduledTime: '2026-12-25T08:00:00' }),
    ]);
    expect(mockNotifyCaregivers).toHaveBeenCalledTimes(1);
    expect(mockNotifyCaregivers).toHaveBeenCalledWith(
      'user-1',
      'Parol',
      '2026-12-25T08:00:00',
      'missed'
    );
    expect(useMedicineStore.getState().snoozes).toEqual([]);
  });

  // Native alarm ve gece yinelemeleri hatırlatma başına TEK yuvadadır: eskisini iptal etmek
  // yeni ertelemeninkini siler.
  it('yeniden ertelenen dozda eski kaydın temizliği yeni ertelemeyi iptal etmez', async () => {
    jest.setSystemTime(at(10, 0));
    useMedicineStore
      .getState()
      .createSnooze(
        'med-1',
        'rt-1',
        '2026-12-25T08:00:00',
        at(10, 20),
        'snooze-med-1-rt-1-s2',
        's2'
      );
    jest.setSystemTime(at(10, 10));
    mockCancel.mockClear();

    expect(await useMedicineStore.getState().cleanupStaleSnoozes()).toBe(1);
    expect(mockCancel).not.toHaveBeenCalled();
    expect(useMedicineStore.getState().snoozes.map(item => item.id)).toEqual(['s2']);
  });
});

describe('gece yarısını aşan doz', () => {
  const night = (day: number, hours: number, minutes: number) =>
    new Date(2026, 11, day, hours, minutes);

  beforeEach(() => {
    jest.useFakeTimers({ now: night(25, 23, 5) });
    jest.clearAllMocks();
    useMedicineStore.setState({
      userId: 'user-1',
      medicines: [medicine],
      reminderTimes: [{ ...reminder, time: '22:30' }],
      medicineLogs: [],
      snoozes: [],
      doseSnoozeCounts: {},
    });
    // 22:30 dozu 23:05'te ertelendi: 23:10'da çalacak, yanıt süresi 00:10'da dolacak.
    useMedicineStore
      .getState()
      .createSnooze(
        'med-1',
        'rt-1',
        '2026-12-25T22:30:00',
        night(25, 23, 10),
        'snooze-med-1-rt-1-s1',
        's1'
      );
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('erteleme kaydı temizlenmiş olsa da doz bir kez kaçırıldı yazılır', async () => {
    expect(await openAppAt(night(26, 0, 9))).toEqual([]);

    await openAppAt(night(26, 7, 0));
    const logs = await openAppAt(night(26, 7, 5));

    expect(logs).toEqual([
      expect.objectContaining({ scheduledTime: '2026-12-25T22:30:00', status: 'missed' }),
    ]);
    expect(mockNotifyCaregivers).toHaveBeenCalledTimes(1);
    expect(mockNotifyCaregivers).toHaveBeenCalledWith(
      'user-1',
      'Parol',
      '2026-12-25T22:30:00',
      'missed'
    );
  });
});
