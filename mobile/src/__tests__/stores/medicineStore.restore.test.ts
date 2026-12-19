/**
 * Yedekten geri yukleme (restoreFromBackup / importData) sozlesme testleri.
 *
 * Kilitlenen hatalar:
 *   1. Geri yukleme `importData`yi ATLIYOR, ham `setState` yaziyordu: dogrulama
 *      ve alarm yeniden planlamasi yoktu; eski ilaclarin alarmlari calmaya
 *      devam ediyordu.
 *   2. `validateSyncData` gercek bir Medicine/MedicineLog'u (dosageAmount,
 *      isCritical, medicineName ...) `.strict()` yuzunden REDDEDIYORDU; yani
 *      importData'ya yonlendirmek her gercek yedegi bozardi.
 *   3. Yedekte olmayan yerel kayitlar tombstone'suz birakilinca bir sonraki
 *      bulut senkronunda geri geliyordu.
 *
 * Dogrulayici BURADA mock'lanmaz (advanced testte mock'lu).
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

const mockCancelMedicineNotifications = jest.fn().mockResolvedValue(undefined);
const mockCancelNotification = jest.fn().mockResolvedValue(undefined);
const mockRescheduleFromState = jest.fn().mockResolvedValue(undefined);

jest.mock('../../utils/notifications', () => ({
  ...jest.requireActual('../../utils/notifications'),
  cancelMedicineNotifications: (...args: unknown[]) => mockCancelMedicineNotifications(...args),
  cancelNotification: (...args: unknown[]) => mockCancelNotification(...args),
  cancelAllNotifications: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../../stores/helpers/reschedule', () => ({
  ...jest.requireActual('../../stores/helpers/reschedule'),
  rescheduleActiveNotificationsFromState: (...args: unknown[]) => mockRescheduleFromState(...args),
}));

import { useMedicineStore } from '../../stores/medicineStore';
import { COALESCE_WINDOW_MS } from '../../utils/notifications/rescheduleCoalescer';
import { __resetRescheduleCoalescerForTests } from '../../utils/notifications/rescheduleCoalescer';
import type { Medicine, MedicineLog, ReminderTime, UserSettings } from '../../types';
import type { SyncData } from '../../services/firestoreSync';

const gunOnce = (n: number) => new Date(Date.now() - n * 86400000).toISOString();

/** Uygulamanin GERCEKTE urettigi alanlari tasiyan ilac (strict semayi sinar). */
const gercekIlac = (id: string, updatedAt = gunOnce(1)): Medicine => ({
  id,
  name: `Ilac ${id}`,
  dosage: '500 mg',
  dosageAmount: '500',
  frequency: 2,
  color: '#FF6B6B',
  startDate: '2024-01-01',
  isActive: true,
  isCritical: true,
  activeIngredients: ['parasetamol'],
  imageStoragePath: 'users/u/medicines/x.jpg',
  createdAt: gunOnce(30),
  updatedAt,
});

const gercekDoz = (id: string, medicineId: string): ReminderTime => ({
  id,
  medicineId,
  time: '09:00',
  isEnabled: true,
});

const gercekLog = (id: string, medicineId: string, reminderTimeId: string): MedicineLog => ({
  id,
  medicineId,
  medicineName: 'Ilac',
  reminderTimeId,
  scheduledTime: gunOnce(1),
  status: 'taken',
  createdAt: gunOnce(1),
});

const yedekAyarlari = {
  wakeUpTime: '07:30',
  sleepTime: '23:30',
  notificationSound: 'default',
  vibrationEnabled: true,
  fullScreenAlarmEnabled: true,
  language: 'tr',
  snoozeDuration: 10,
  quietHoursEnabled: false,
  quietHoursStart: '22:00',
  quietHoursEnd: '07:00',
  alarmModeEnabled: true,
} as unknown as UserSettings;

const yedek = (overrides: Partial<SyncData> = {}): SyncData => ({
  medicines: [gercekIlac('yedek-1')],
  reminderTimes: [gercekDoz('yedek-1_0', 'yedek-1'), gercekDoz('yedek-1_1', 'yedek-1')],
  medicineLogs: [gercekLog('log-1', 'yedek-1', 'yedek-1_0')],
  settings: yedekAyarlari,
  ...overrides,
});

describe('yedekten geri yukleme', () => {
  beforeEach(async () => {
    jest.useFakeTimers();
    __resetRescheduleCoalescerForTests();
    await useMedicineStore.getState().clearAllData();
    jest.clearAllMocks();
    mockCancelMedicineNotifications.mockResolvedValue(undefined);
    mockCancelNotification.mockResolvedValue(undefined);
    mockRescheduleFromState.mockResolvedValue(undefined);
  });

  afterEach(() => {
    __resetRescheduleCoalescerForTests();
    jest.useRealTimers();
  });

  const eskiVeriyiYukle = () => {
    useMedicineStore.setState({
      medicines: [gercekIlac('eski-1'), gercekIlac('eski-2')],
      reminderTimes: [gercekDoz('eski-1_0', 'eski-1'), gercekDoz('eski-2_0', 'eski-2')],
    });
  };

  it('GERCEK bir yedek (dosageAmount/isCritical/medicineName...) dogrulamadan GECER', () => {
    const ok = useMedicineStore.getState().importData(yedek());

    expect(ok).toBe(true);
    const state = useMedicineStore.getState();
    expect(state.medicines.map(m => m.id)).toEqual(['yedek-1']);
    expect(state.medicines[0].isCritical).toBe(true);
    expect(state.medicines[0].dosageAmount).toBe('500');
    expect(state.medicineLogs[0].medicineName).toBe('Ilac');
  });

  it('gecersiz yedek durumu DEGISTIRMEZ ve false doner', async () => {
    eskiVeriyiYukle();
    const bozuk = yedek({ medicines: [{ id: 'x' } as unknown as Medicine] });

    const ok = await useMedicineStore.getState().restoreFromBackup(bozuk);

    expect(ok).toBe(false);
    expect(useMedicineStore.getState().medicines.map(m => m.id)).toEqual(['eski-1', 'eski-2']);
    // Dogrulama basarisizsa alarmlara DOKUNULMAZ.
    expect(mockCancelMedicineNotifications).not.toHaveBeenCalled();
  });

  it('ASIL REGRESYON: eski ilaclarin alarmlari iptal edilir, yeniler yeniden planlanir', async () => {
    eskiVeriyiYukle();

    const ok = await useMedicineStore.getState().restoreFromBackup(yedek());
    expect(ok).toBe(true);

    const iptalEdilen = mockCancelMedicineNotifications.mock.calls.map(c => c[0]);
    expect(iptalEdilen).toEqual(expect.arrayContaining(['eski-1', 'eski-2']));

    // Yeniden planlama birlestirme penceresinden sonra YENI durumla calisir.
    await jest.advanceTimersByTimeAsync(COALESCE_WINDOW_MS + 50);
    expect(mockRescheduleFromState).toHaveBeenCalledTimes(1);
    const planlananDurum = mockRescheduleFromState.mock.calls[0][0] as {
      medicines: Medicine[];
    };
    expect(planlananDurum.medicines.map(m => m.id)).toEqual(['yedek-1']);
  });

  it('iptal, durum degismeden ONCE tamamlanir (eski doz saatleri okunabilsin)', async () => {
    eskiVeriyiYukle();
    let iptalSirasindakiIlaclar: string[] = [];
    mockCancelMedicineNotifications.mockImplementation(async () => {
      await Promise.resolve();
      iptalSirasindakiIlaclar = useMedicineStore.getState().medicines.map(m => m.id);
    });

    await useMedicineStore.getState().restoreFromBackup(yedek());

    expect(iptalSirasindakiIlaclar).toEqual(['eski-1', 'eski-2']);
  });

  it('yedekte OLMAYAN yerel kayitlar icin silme kaydi yazilir (buluttan geri gelmesin)', async () => {
    eskiVeriyiYukle();

    await useMedicineStore.getState().restoreFromBackup(yedek());

    const { deletions } = useMedicineStore.getState();
    expect(Object.keys(deletions.medicines).sort()).toEqual(['eski-1', 'eski-2']);
    expect(Object.keys(deletions.reminderTimes).sort()).toEqual(['eski-1_0', 'eski-2_0']);
  });

  it('daha once silinmis bir ilac yedekle geri gelirse tombstone onu SILMEZ', async () => {
    useMedicineStore.setState({
      medicines: [],
      deletions: {
        medicines: { 'yedek-1': gunOnce(1) },
        reminderTimes: { 'yedek-1_0': gunOnce(1) },
      },
    });
    // Yedekteki kayit silmeden ESKI (updatedAt < tombstone).
    const eskiYedek = yedek({
      medicines: [gercekIlac('yedek-1', gunOnce(10))],
    });

    await useMedicineStore.getState().restoreFromBackup(eskiYedek);

    const { medicines, reminderTimes, deletions } = useMedicineStore.getState();
    const med = medicines.find(m => m.id === 'yedek-1')!;
    expect(med.updatedAt > deletions.medicines['yedek-1']).toBe(true);
    const doz = reminderTimes.find(r => r.id === 'yedek-1_0')!;
    expect((doz.updatedAt ?? '') > deletions.reminderTimes['yedek-1_0']).toBe(true);
  });

  it('yedegin ayarlari mevcut ayarlarin UZERINE birlesir (yerel-ozel alanlar kalir)', async () => {
    useMedicineStore.setState({
      settings: {
        ...useMedicineStore.getState().settings,
        ttsEnabled: true,
        wakeUpTime: '06:00',
      } as UserSettings,
    });

    await useMedicineStore.getState().restoreFromBackup(yedek());

    const { settings } = useMedicineStore.getState();
    expect(settings.wakeUpTime).toBe('07:30');
    expect(settings.ttsEnabled).toBe(true);
  });

  it('eski erteleme (snooze) kayitlari temizlenir', async () => {
    useMedicineStore.setState({
      snoozes: [
        {
          id: 's1',
          medicineId: 'eski-1',
          reminderTimeId: 'eski-1_0',
          originalScheduledTime: gunOnce(0),
          triggerTime: gunOnce(0),
          notificationId: 'snooze-eski-1-eski-1_0-1',
          snoozeCount: 1,
          isActive: true,
          createdAt: gunOnce(0),
        },
      ],
      doseSnoozeCounts: { 'eski-1_0|2026-12-19': 1 },
    } as never);

    await useMedicineStore.getState().restoreFromBackup(yedek());

    expect(useMedicineStore.getState().snoozes).toEqual([]);
    expect(useMedicineStore.getState().doseSnoozeCounts).toEqual({});
  });
});
