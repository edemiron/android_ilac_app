/**
 * Bugün ekranındaki "Geri al" — depo düzeyi.
 *
 * Kural: geri alma süresi dolana kadar doz kaydı telefondan ÇIKMAZ (ne tekil yazım, ne tam
 * eşitleme, ne kuyruk). Böylece geri alınan doz bakıcıya hiç bildirilmez ve başka telefondan
 * geri gelmez. Geri alınınca kayıt, stok, erteleme ve alarm birlikte eski hâline döner.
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

// Ortak taklitte `default` yok; depo notifee'yi `import()` ile yükler ve onu kullanır.
jest.mock('@notifee/react-native', () => ({
  __esModule: true,
  default: {
    createChannel: jest.fn().mockResolvedValue('stock_alerts'),
    displayNotification: jest.fn().mockResolvedValue(undefined),
    cancelNotification: jest.fn().mockResolvedValue(undefined),
  },
  AndroidImportance: { HIGH: 4, DEFAULT: 3 },
  AndroidVisibility: { PUBLIC: 1 },
  AndroidStyle: { BIGTEXT: 1, BIGPICTURE: 2 },
  TriggerType: { TIMESTAMP: 0 },
  AlarmType: { SET_ALARM_CLOCK: 0 },
}));

const mockUploadAll = jest.fn();
const mockDownloadAll = jest.fn();
const mockSaveLog = jest.fn();
jest.mock('../../services/firestoreSync', () => ({
  uploadAllDataToCloud: (...args: unknown[]) => mockUploadAll(...args),
  downloadAllDataFromCloud: (...args: unknown[]) => mockDownloadAll(...args),
  saveMedicineToCloud: jest.fn().mockResolvedValue(undefined),
  deleteMedicineFromCloud: jest.fn().mockResolvedValue(undefined),
  saveMedicineLogToCloud: (...args: unknown[]) => mockSaveLog(...args),
  syncSettingsToCloud: jest.fn().mockResolvedValue(undefined),
  syncDeletionsToCloud: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../../stores/consentStore', () => ({
  isCloudSyncAllowed: jest.fn().mockResolvedValue(true),
  getConsentStatus: jest.fn(() => 'granted'),
  setActiveConsentUser: jest.fn(),
  resetConsents: jest.fn().mockResolvedValue(undefined),
}));

const mockNotifyCaregivers = jest.fn();
jest.mock('../../services/caregiverNotificationService', () => ({
  notifyCaregiversAboutMedicineStatus: (...args: unknown[]) => mockNotifyCaregivers(...args),
}));

const mockSchedule = jest.fn();
const mockScheduleSnooze = jest.fn();
const mockCancel = jest.fn();
const mockCallOrder: string[] = [];
jest.mock('../../utils/notifications', () => ({
  ...jest.requireActual('../../utils/notifications'),
  scheduleMedicineNotification: (...args: unknown[]) => mockSchedule(...args),
  scheduleSnoozeNotification: (...args: unknown[]) => mockScheduleSnooze(...args),
  cancelNotification: (...args: unknown[]) => mockCancel(...args),
  cancelMedicineNotifications: jest.fn().mockResolvedValue(undefined),
  cancelAllNotifications: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('../../utils/notifications/rescheduleCoalescer', () => ({
  requestFullReschedule: jest.fn(),
}));

import notifee from '@notifee/react-native';
import { isCloudSyncAllowed } from '../../stores/consentStore';
import { useMedicineStore, whenNotificationWorkSettled } from '../../stores/medicineStore';
import { createDefaultUserSettings } from '../../utils/defaultSettings';
import { clearOutbox, flushOutbox, getOutboxEntries } from '../../utils/outboxStore';
import { createMedicine, createReminderTime } from '../helpers/factories';
import type { MedicineLog, Snooze } from '../../types';

const DOSE = '2026-09-09T08:00:00';
const settings = createDefaultUserSettings({ quietHoursEnabled: true, alarmSound: 'alarm' });
const medicine = createMedicine({
  id: 'm1',
  name: 'Parol',
  startDate: '2026-01-01T00:00:00',
  stockEnabled: true,
  stockCount: 10,
  stockThreshold: 2,
});
const reminderTime = createReminderTime({ id: 'r1', medicineId: 'm1', time: '08:00' });

const store = () => useMedicineStore.getState();
const at = (hour: number, minute = 0, second = 0) =>
  jest.setSystemTime(new Date(2026, 8, 9, hour, minute, second));
/** Bekleyen söz zincirlerini (kuyruk, eşitleme, bildirim) bitirir; saati ilerletmez. */
const settle = async () => {
  for (let i = 0; i < 40; i++) await Promise.resolve();
  await whenNotificationWorkSettled();
  for (let i = 0; i < 40; i++) await Promise.resolve();
};
const take = () => store().logMedicineTaken('r1', DOSE, 'm1', undefined, { undoable: true });
const skip = () =>
  store().logMedicineSkipped('r1', DOSE, 'm1', undefined, 'forgot', undefined, { undoable: true });
const stock = () => store().medicines[0].stockCount;
const uploadedLogs = () =>
  mockUploadAll.mock.calls.flatMap(
    ([, data]) => (data as { medicineLogs: MedicineLog[] }).medicineLogs
  );
const oldLog = (status: MedicineLog['status']): MedicineLog => ({
  id: `old-${status}`,
  medicineId: 'm1',
  reminderTimeId: 'r1',
  scheduledTime: DOSE,
  status,
});
const snooze = (triggerTime: Date): Snooze => ({
  id: 's1',
  medicineId: 'm1',
  reminderTimeId: 'r1',
  originalScheduledTime: DOSE,
  triggerTime: triggerTime.toISOString(),
  notificationId: 'snooze-m1-r1-s1',
  snoozeCount: 1,
  isActive: true,
  createdAt: new Date(2026, 8, 9, 8, 1).toISOString(),
});

beforeEach(async () => {
  jest.useFakeTimers();
  at(8, 5);
  await settle();
  await clearOutbox();
  jest.clearAllMocks();
  mockCallOrder.length = 0;
  jest.mocked(isCloudSyncAllowed).mockResolvedValue(true);
  mockUploadAll.mockResolvedValue(undefined);
  mockDownloadAll.mockResolvedValue(null);
  mockSaveLog.mockResolvedValue(undefined);
  mockNotifyCaregivers.mockResolvedValue(undefined);
  mockCancel.mockImplementation(async (id: string) => {
    mockCallOrder.push(`cancel:${id}`);
  });
  mockSchedule.mockImplementation(async (_m, _r, _s, _b, nextDay: boolean) => {
    mockCallOrder.push(nextDay ? 'schedule:next-day' : 'schedule:today');
    return 'alarm-m1-r1';
  });
  mockScheduleSnooze.mockImplementation(async ({ triggerTime }: { triggerTime: Date }) => {
    mockCallOrder.push('schedule:snooze');
    return { notificationId: 'snooze-m1-r1-s1', triggerTime };
  });
  useMedicineStore.setState({
    userId: 'u1',
    medicines: [medicine],
    reminderTimes: [reminderTime],
    medicineLogs: [],
    snoozes: [],
    doseSnoozeCounts: {},
    undoableDoses: [],
    settings,
  });
});
afterEach(() => {
  jest.useRealTimers();
});

describe('bekletme — süre dolana kadar kayıt telefondan çıkmaz', () => {
  it.each([
    ['Aldım', take],
    ['Dozu atla', skip],
  ])('%s: buluta yazılmaz, bakıcıya haber gitmez', async (_label, mark) => {
    mark();
    await settle();

    expect(store().medicineLogs).toHaveLength(1);
    expect(mockSaveLog).not.toHaveBeenCalled();
    expect(mockNotifyCaregivers).not.toHaveBeenCalled();
  });

  it('stok düşümünün başlattığı tam eşitleme bekleyen kaydı yüklemez', async () => {
    take();
    await settle();

    expect(mockUploadAll).toHaveBeenCalled();
    expect(uploadedLogs()).toEqual([]);
  });

  it('bulutta hiç veri yokken yapılan ilk yükleme de bekleyen kaydı atlar', async () => {
    useMedicineStore.setState({ medicines: [{ ...medicine, stockEnabled: false }] });
    take();
    await store().syncFromCloud();

    expect(mockUploadAll).toHaveBeenCalledTimes(1);
    expect(uploadedLogs()).toEqual([]);
  });

  it('bağlantı dönüşündeki kuyruk boşaltma bekleyen kaydı göndermez', async () => {
    take();
    await settle();
    const deliver = jest.fn().mockResolvedValue(undefined);
    await flushOutbox(deliver);

    expect(deliver).not.toHaveBeenCalled();
  });

  it('uygulama süre içinde kapanırsa kayıt kuyrukta durur ve sonradan gider', async () => {
    take();
    await settle();
    expect((await getOutboxEntries()).map(entry => entry.id)).toEqual([store().medicineLogs[0].id]);

    jest.setSystemTime(new Date(2026, 8, 9, 8, 15));
    const deliver = jest.fn().mockResolvedValue(undefined);
    await flushOutbox(deliver);

    expect(deliver).toHaveBeenCalledTimes(1);
  });

  it('misafirde ya da bulut izni yokken kuyruğa yedek yazılmaz', async () => {
    jest.mocked(isCloudSyncAllowed).mockResolvedValue(false);
    take();
    await settle();

    expect(await getOutboxEntries()).toEqual([]);
  });

  it('kuyruğa yedeklenmeden geri alınan doz sonradan kuyruğa girmez', async () => {
    take();
    store().undoDoses();
    await settle();

    expect(await getOutboxEntries()).toEqual([]);
  });

  it('süre dolunca kayıt bir kez yazılır, bakıcıya bir kez haber gider, kuyruk boşalır', async () => {
    take();
    await settle();
    store().settleUndoableDoses();
    store().settleUndoableDoses();
    await settle();

    expect(mockSaveLog).toHaveBeenCalledTimes(1);
    expect(mockSaveLog).toHaveBeenCalledWith('u1', store().medicineLogs[0]);
    expect(mockNotifyCaregivers).toHaveBeenCalledTimes(1);
    expect(mockNotifyCaregivers).toHaveBeenCalledWith('u1', 'Parol', DOSE, 'taken');
    expect(await getOutboxEntries()).toEqual([]);
    expect(store().undoableDoses).toEqual([]);
  });

  it('süre dolduğunda bağlantı yoksa kayıt kuyrukta kalır', async () => {
    mockSaveLog.mockRejectedValue(new Error('çevrimdışı'));
    take();
    await settle();
    store().settleUndoableDoses();
    await settle();

    expect(await getOutboxEntries()).toHaveLength(1);
  });

  it('seçenek verilmezse (alarm ekranı, bildirim) kayıt eskisi gibi hemen gider', async () => {
    store().logMedicineTaken('r1', DOSE, 'm1');
    await settle();

    expect(mockSaveLog).toHaveBeenCalledTimes(1);
    expect(mockNotifyCaregivers).toHaveBeenCalledTimes(1);
    expect(store().undoableDoses).toEqual([]);
  });

  it('atlanan doz süre dolmadan alarmdan "alındı" olursa iki kayıt da gider, geri alma kapanır', async () => {
    skip();
    store().logMedicineTaken('r1', DOSE, 'm1');
    await settle();

    expect(mockNotifyCaregivers.mock.calls.map(call => call[3])).toEqual(['skipped', 'taken']);
    expect(store().undoDoses()).toBeNull();
    expect(store().medicineLogs.map(log => log.status)).toEqual(['taken']);
  });
});

describe('geri alma — doz kaydı', () => {
  it('kayıt silinir, buluta ve bakıcıya hiçbir şey gitmez', async () => {
    take();
    await settle();
    store().undoDoses();
    await settle();

    expect(store().medicineLogs).toEqual([]);
    expect(await getOutboxEntries()).toEqual([]);
    expect(mockSaveLog).not.toHaveBeenCalled();
    expect(mockNotifyCaregivers).not.toHaveBeenCalled();
    expect(uploadedLogs()).toEqual([]);
  });

  it('sonraki eşitleme dozu geri getirmez', async () => {
    take();
    await settle();
    store().undoDoses();
    mockDownloadAll.mockResolvedValue({
      medicines: [medicine],
      reminderTimes: [reminderTime],
      medicineLogs: uploadedLogs(),
      settings: {},
    });
    await store().syncFromCloud();

    expect(store().medicineLogs).toEqual([]);
  });

  it.each(['missed', 'skipped'] as const)(
    'yerine geçtiği "%s" kaydı geri gelir',
    async replaced => {
      useMedicineStore.setState({ medicineLogs: [oldLog(replaced)] });
      take();
      expect(store().medicineLogs.map(log => log.status)).toEqual(['taken']);
      store().undoDoses();

      expect(store().medicineLogs).toEqual([oldLog(replaced)]);
    }
  );

  it('birlikte işaretlenen ilaçlar birlikte geri alınır', async () => {
    useMedicineStore.setState({
      medicines: [medicine, createMedicine({ id: 'm2', name: 'Coraspin' })],
      reminderTimes: [
        reminderTime,
        createReminderTime({ id: 'r2', medicineId: 'm2', time: '08:00' }),
      ],
    });
    take();
    store().logMedicineTaken('r2', DOSE, 'm2', undefined, { undoable: true });
    expect(store().medicineLogs).toHaveLength(2);
    store().undoDoses();

    expect(store().medicineLogs).toEqual([]);
  });

  it('süre dolduktan sonra ve ikinci dokunuşta hiçbir şey değişmez', async () => {
    take();
    store().settleUndoableDoses();
    expect(store().undoDoses()).toBeNull();
    expect(store().medicineLogs).toHaveLength(1);
    expect(stock()).toBe(9);
  });

  it('geri alınan doz yeniden "Aldım" denince normal kaydedilir', async () => {
    take();
    store().undoDoses();
    take();
    store().settleUndoableDoses();
    await settle();

    expect(store().medicineLogs.map(log => log.status)).toEqual(['taken']);
    expect(stock()).toBe(9);
    expect(mockSaveLog).toHaveBeenCalledTimes(1);
  });

  it('bütün veriler silinince bekleyen doz yeni hesaba taşınmaz', async () => {
    take();
    await store().clearAllData();

    expect(store().undoableDoses).toEqual([]);
  });
});

describe('geri alma — stok', () => {
  it('düşen adet güncel stoğa eklenir', () => {
    take();
    expect(stock()).toBe(9);
    store().updateMedicineStock('m1', 39);
    store().undoDoses();

    expect(stock()).toBe(40);
  });

  it.each([
    ['2 tablet', 10, 8],
    ['1/2 tablet', 10, 9.5],
    ['1/3 tablet', 1, 0.6667],
    ['2 tablet', 1, 0],
  ])('"%s" dozunda %d stoktan düşen adet kadarı geri gelir', (dosage, before, after) => {
    useMedicineStore.setState({
      medicines: [{ ...medicine, dosage, stockCount: before, stockUnit: 'tablet' }],
    });
    take();
    expect(stock()).toBe(after);
    store().undoDoses();

    expect(stock()).toBe(before);
  });

  it('stok zaten 0 iken alınan doz geri alınınca olmayan hap eklenmez', () => {
    useMedicineStore.setState({ medicines: [{ ...medicine, stockCount: 0 }] });
    take();
    store().undoDoses();

    expect(stock()).toBe(0);
  });

  it('stok takibi kapalıysa sayı değişmez', () => {
    useMedicineStore.setState({ medicines: [{ ...medicine, stockEnabled: false }] });
    take();
    store().undoDoses();

    expect(stock()).toBe(10);
  });

  it('atlanan dozda stok oynamaz', () => {
    skip();
    store().undoDoses();

    expect(stock()).toBe(10);
  });

  it('bu dozun çıkardığı "stok azalıyor" bildirimi kaldırılır', async () => {
    useMedicineStore.setState({ medicines: [{ ...medicine, stockCount: 3 }] });
    take();
    await settle();
    store().undoDoses();
    await settle();

    expect(notifee.cancelNotification).toHaveBeenCalledWith('stock_m1');
  });
});

describe('geri alma — alarm', () => {
  it('saati gelmemiş dozun alarmı, iptal bittikten sonra bugüne kullanıcı ayarlarıyla kurulur', async () => {
    at(7, 40);
    take();
    const result = store().undoDoses();
    await settle();

    expect(mockCallOrder).toEqual(['cancel:alarm-m1-r1', 'schedule:next-day', 'schedule:today']);
    expect(mockSchedule).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: 'm1' }),
      reminderTime,
      settings,
      false,
      false
    );
    expect(result).toBe('rings');
  });

  it('saati geçmiş dozda ek alarm kurulmaz, ekrana "bugün çalmaz" bilgisi döner', async () => {
    take();
    const result = store().undoDoses();
    await settle();

    // `false`: bugünün saati geçtiği için alarm kendiliğinden yarına kurulur.
    expect(mockSchedule).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.anything(),
      settings,
      false,
      false
    );
    expect(mockScheduleSnooze).not.toHaveBeenCalled();
    expect(result).toBe('silent');
  });

  it('eski kaydı geri gelen doz bugün için kapalıdır: alarm yarına kurulur', async () => {
    at(7, 40);
    useMedicineStore.setState({ medicineLogs: [oldLog('skipped')] });
    take();
    const result = store().undoDoses();
    await settle();

    expect(mockCallOrder[mockCallOrder.length - 1]).toBe('schedule:next-day');
    expect(result).toBe('restored');
  });

  it('ertelenmiş doz eski saatine döner, erteleme hakkı değişmez', async () => {
    const ringsAt = new Date(2026, 8, 9, 8, 15);
    useMedicineStore.setState({
      snoozes: [snooze(ringsAt)],
      doseSnoozeCounts: { 'r1|2026-09-09': 1 },
    });
    take();
    expect(store().snoozes[0].isActive).toBe(false);
    const result = store().undoDoses();
    await settle();

    expect(store().snoozes).toEqual([snooze(ringsAt)]);
    expect(store().doseSnoozeCounts).toEqual({ 'r1|2026-09-09': 1 });
    expect(mockScheduleSnooze).toHaveBeenCalledTimes(1);
    expect(mockScheduleSnooze).toHaveBeenCalledWith(
      expect.objectContaining({
        snoozeId: 's1',
        originalScheduledTime: DOSE,
        snoozeCount: 1,
        settings,
        triggerTime: ringsAt,
      })
    );
    expect(mockCallOrder[mockCallOrder.length - 1]).toBe('schedule:snooze');
    expect(result).toBe('rings');
  });

  it('erteleme saati bekleme süresine denk geldiyse alarm hemen çalar', async () => {
    at(8, 14, 55);
    useMedicineStore.setState({ snoozes: [snooze(new Date(2026, 8, 9, 8, 15))] });
    take();
    at(8, 15, 3);
    const result = store().undoDoses();
    await settle();

    const { triggerTime } = mockScheduleSnooze.mock.calls[0][0] as { triggerTime: Date };
    expect(triggerTime).toEqual(new Date(2026, 8, 9, 8, 15, 8));
    expect(store().snoozes).toHaveLength(1);
    expect(store().snoozes[0].triggerTime).toBe(triggerTime.toISOString());
    expect(result).toBe('rings');
  });

  it('dozun kendi saati bekleme süresine denk geldiyse alarm kaybolmaz, hemen çalar', async () => {
    at(7, 59, 55);
    take();
    at(8, 0, 3);
    const result = store().undoDoses();
    await settle();

    expect(mockScheduleSnooze).toHaveBeenCalledTimes(1);
    expect(mockScheduleSnooze).toHaveBeenCalledWith(
      expect.objectContaining({
        originalScheduledTime: DOSE,
        settings,
        triggerTime: new Date(2026, 8, 9, 8, 0, 8),
      })
    );
    expect(store().snoozes.filter(item => item.isActive)).toHaveLength(1);
    expect(store().doseSnoozeCounts).toEqual({});
    expect(result).toBe('rings');
  });

  describe('Gece Modu (23.00–07.00, 5 dk arayla 3 yineleme)', () => {
    const NIGHT_DOSE = '2026-09-09T23:00:00';
    const takeAtNight = () =>
      store().logMedicineTaken('r1', NIGHT_DOSE, 'm1', undefined, { undoable: true });
    const scheduledSnoozes = () =>
      mockScheduleSnooze.mock.calls.map(
        ([request]) => (request as { triggerTime: Date }).triggerTime
      );

    beforeEach(() =>
      useMedicineStore.setState({ reminderTimes: [{ ...reminderTime, time: '23:00' }] })
    );

    it('çalmış alarmın kalan yinelemesi geri gelir, erteleme hakkı harcanmaz', async () => {
      at(23, 7);
      takeAtNight();
      at(23, 7, 6);
      const result = store().undoDoses();
      await settle();

      // 23.05 çaldı; sıradaki yineleme 23.10'du.
      expect(scheduledSnoozes()).toEqual([new Date(2026, 8, 9, 23, 10)]);
      expect(mockCallOrder[mockCallOrder.length - 1]).toBe('schedule:snooze');
      expect(store().doseSnoozeCounts).toEqual({});
      expect(result).toBe('rings');
    });

    it('çalmış ertelemenin yinelemesi, ana alarmınkinin yerine geçer', async () => {
      const rung = { ...snooze(new Date(2026, 8, 9, 23, 12)), originalScheduledTime: NIGHT_DOSE };
      useMedicineStore.setState({ snoozes: [rung], doseSnoozeCounts: { 'r1|2026-09-09': 1 } });
      at(23, 13);
      takeAtNight();
      const result = store().undoDoses();
      await settle();

      expect(scheduledSnoozes()).toEqual([new Date(2026, 8, 9, 23, 17)]);
      expect(store().doseSnoozeCounts).toEqual({ 'r1|2026-09-09': 1 });
      expect(result).toBe('rings');
    });

    it('yineleme bekleme süresine denk geldiyse hemen çalar', async () => {
      at(23, 9, 57);
      takeAtNight();
      at(23, 10, 2);
      store().undoDoses();
      await settle();

      expect(scheduledSnoozes()).toEqual([new Date(2026, 8, 9, 23, 10, 7)]);
    });

    it('bütün yinelemeler çaldıysa doz sessiz bekler', async () => {
      at(23, 16);
      takeAtNight();
      const result = store().undoDoses();
      await settle();

      expect(mockScheduleSnooze).not.toHaveBeenCalled();
      expect(result).toBe('silent');
    });

    it('saati gelmemiş dozda yineleme aranmaz: ana alarm kendi yinelemeleriyle kurulur', async () => {
      at(22, 50);
      takeAtNight();
      const result = store().undoDoses();
      await settle();

      expect(mockScheduleSnooze).not.toHaveBeenCalled();
      expect(mockCallOrder[mockCallOrder.length - 1]).toBe('schedule:today');
      expect(result).toBe('rings');
    });
  });

  it('birlikte geri alınan ilaçlardan biri bile bugün çalmayacaksa bilgi "çalmaz" olur', () => {
    useMedicineStore.setState({
      medicines: [medicine, createMedicine({ id: 'm2', name: 'Coraspin' })],
      reminderTimes: [
        reminderTime,
        createReminderTime({ id: 'r2', medicineId: 'm2', time: '08:00' }),
      ],
      snoozes: [snooze(new Date(2026, 8, 9, 8, 15))],
    });
    take();
    store().logMedicineTaken('r2', DOSE, 'm2', undefined, { undoable: true });

    expect(store().undoDoses()).toBe('silent');
  });

  it('çoktan çalmış erteleme yeniden çaldırılmaz', async () => {
    useMedicineStore.setState({ snoozes: [snooze(new Date(2026, 8, 9, 8, 3))] });
    take();
    const result = store().undoDoses();
    await settle();

    expect(mockScheduleSnooze).not.toHaveBeenCalled();
    expect(store().snoozes[0].isActive).toBe(true);
    expect(result).toBe('silent');
  });

  it('geçmiş günün dozunda bugünün alarmı yerinde kalır', async () => {
    at(7, 40);
    const yesterday = '2026-09-08T08:00:00';
    store().logMedicineTaken('r1', yesterday, 'm1', undefined, { undoable: true });
    const result = store().undoDoses();
    await settle();

    expect(mockCallOrder[mockCallOrder.length - 1]).toBe('schedule:today');
    expect(result).toBe('restored');
  });

  it('ilaç bu arada kapatıldıysa alarm kurulmaz', async () => {
    at(7, 40);
    take();
    await settle();
    mockSchedule.mockClear();
    useMedicineStore.setState({ medicines: [{ ...medicine, isActive: false }] });
    store().undoDoses();
    await settle();

    expect(mockSchedule).not.toHaveBeenCalled();
  });
});
