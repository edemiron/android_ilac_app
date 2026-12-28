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

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Timestamp } from 'firebase/firestore';
import { useMedicineStore } from '../../stores/medicineStore';
import { mergeMedicinesByUpdatedAt } from '../../stores/helpers/sync';
import { decideCloudWrite } from '../../services/cloudWriteDecision';
import { STORAGE_KEYS } from '../../constants';
import { uploadAllDataToCloud } from '../../services/firestoreSync';
import { COALESCE_WINDOW_MS } from '../../utils/notifications/rescheduleCoalescer';
import { __resetRescheduleCoalescerForTests } from '../../utils/notifications/rescheduleCoalescer';
import type { Medicine, MedicineForm, MedicineLog, ReminderTime, UserSettings } from '../../types';
import type { SyncData } from '../../services/firestoreSync';
import { grantConsent } from '../helpers/consent';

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
    grantConsent('cloudSync', 'kullanici-1');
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

  // Semada olmayan tek bir form, yedegin TAMAMINI reddettiriyordu ('inhaler' eksikti).
  it('her ilac formunu tasiyan yedek geri yuklenir', () => {
    const formlar: Record<MedicineForm, true> = {
      tablet: true,
      capsule: true,
      syrup: true,
      drops: true,
      injection: true,
      cream: true,
      spray: true,
      inhaler: true,
      powder: true,
      patch: true,
      suppository: true,
      other: true,
    };
    const medicines = (Object.keys(formlar) as MedicineForm[]).map(form => ({
      ...gercekIlac(`yedek-${form}`),
      form,
    }));

    const ok = useMedicineStore.getState().importData(yedek({ medicines }));

    expect(ok).toBe(true);
    expect(useMedicineStore.getState().medicines.map(m => m.form)).toEqual(Object.keys(formlar));
  });

  it('ASIL REGRESYON: listede olmayan form (eski AI kaydi) butun yedegi reddettirmez', () => {
    const { form: _form, ...formsuz } = gercekIlac('formsuz');
    const ilacla = (id: string, form: unknown) => ({ ...gercekIlac(id), form }) as Medicine;

    const ok = useMedicineStore.getState().importData(
      yedek({
        medicines: [
          ilacla('saglam', 'syrup'),
          ilacla('serbest', 'film tablet'),
          ilacla('taninmayan', 'sampuan'),
          ilacla('bos', null),
          formsuz as Medicine,
        ],
      })
    );

    expect(ok).toBe(true);
    const sonuc = useMedicineStore.getState().medicines;
    expect(sonuc.map(m => m.form)).toEqual(['syrup', 'tablet', 'other', 'other', undefined]);
    // Yedekte form yoksa uydurulmaz.
    expect('form' in sonuc[4]).toBe(false);
  });

  it('ASIL REGRESYON: listede olmayan talimat (eski AI kaydi) yedegi reddettirmez, bilinmiyor sayilir', () => {
    const ilacla = (id: string, instructions: unknown) =>
      ({ ...gercekIlac(id), instructions }) as Medicine;

    const ok = useMedicineStore
      .getState()
      .importData(
        yedek({ medicines: [ilacla('saglam', 'before_meal'), ilacla('serbest', 'tok karnına')] })
      );

    expect(ok).toBe(true);
    expect(useMedicineStore.getState().medicines.map(m => m.instructions)).toEqual([
      'before_meal',
      undefined,
    ]);
  });

  it('ASIL REGRESYON: eski AI kaydinin doz sayisi ve uzun metinleri yedegi reddettirmez', () => {
    const ilacla = (id: string, alanlar: Partial<Medicine>) => ({ ...gercekIlac(id), ...alanlar });

    const ok = useMedicineStore.getState().importData(
      yedek({
        medicines: [
          ilacla('saglam', { frequency: 4, name: 'Parol', dosage: '500 mg' }),
          ilacla('yarim', { frequency: 0.5 }),
          ilacla('kesirli', { frequency: 2.5 }),
          ilacla('fazla', { frequency: 30 }),
          ilacla('uzun', { name: 'A'.repeat(250), dosage: 'B'.repeat(150) }),
        ],
      })
    );

    expect(ok).toBe(true);
    const sonuc = useMedicineStore.getState().medicines;
    // Yukari yuvarlanir: uygulama bu kayitlar icin zaten 1 ve 3 saat kurmustu.
    expect(sonuc.slice(0, 4).map(m => m.frequency)).toEqual([4, 1, 3, 24]);
    expect(sonuc[0]).toMatchObject({ name: 'Parol', dosage: '500 mg' });
    expect([sonuc[4].name.length, sonuc[4].dosage.length]).toEqual([200, 100]);
  });

  // Yedek baska bir cihazdan gelebilir; o cihazin kilit ayarlari burada gecersizdir.
  it('yedekteki kilit ayarlari bu cihazin degerlerini DEGISTIRMEZ', async () => {
    const cihazinKilidi = {
      securityEnabled: false,
      securityType: 'none' as const,
      biometricsEnabled: false,
      lockTimeout: 0,
    };
    useMedicineStore.setState(state => ({ settings: { ...state.settings, ...cihazinKilidi } }));

    const ok = await useMedicineStore.getState().restoreFromBackup(
      yedek({
        settings: {
          ...yedekAyarlari,
          securityEnabled: true,
          securityType: 'both',
          biometricsEnabled: true,
          lockTimeout: 15,
        },
      })
    );

    expect(ok).toBe(true);
    const { settings } = useMedicineStore.getState();
    expect(settings).toMatchObject(cihazinKilidi);
    // Yedegin diger ayarlari uygulanmaya devam eder.
    expect(settings.wakeUpTime).toBe('07:30');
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

  it('ASIL REGRESYON: bakici ("Hasta aldi") logu iceren yedek GERI YUKLENEBILIR', async () => {
    eskiVeriyiYukle();
    // caregiverService.logMedicineTakenByCaregiver'in yazdigi, hasta cihazina
    // inip yedege giren sekil: reminderTimeId yok, medicineId bos, Timestamp.
    const bakiciLogu = {
      id: 'log-bakici',
      medicineId: '',
      medicineName: 'Aspirin',
      scheduledTime: gunOnce(1),
      status: 'taken',
      takenAt: gunOnce(1),
      source: 'caregiver_action',
      actorUid: 'bakici-uid',
      createdAtServer: { seconds: 1766131501, nanoseconds: 0 },
    } as unknown as MedicineLog;

    const ok = await useMedicineStore
      .getState()
      .restoreFromBackup(
        yedek({ medicineLogs: [gercekLog('log-1', 'yedek-1', 'yedek-1_0'), bakiciLogu] })
      );

    expect(ok).toBe(true);
    const { medicineLogs } = useMedicineStore.getState();
    expect(medicineLogs.map(l => l.id)).toEqual(['log-1', 'log-bakici']);
    expect(medicineLogs[1].source).toBe('caregiver_action');
    expect(medicineLogs[1].actorUid).toBe('bakici-uid');
  });

  it('geri yuklenen TUM ilac/doz kayitlari "simdi" damgasi alir (bulutta daha yeni surum ezmesin)', async () => {
    const onceki = Date.now();

    await useMedicineStore.getState().restoreFromBackup(yedek());

    const { medicines, reminderTimes } = useMedicineStore.getState();
    // Yedekteki eski updatedAt (1 gun once) KORUNMAZ.
    expect(medicines).toHaveLength(1);
    expect(reminderTimes).toHaveLength(2);
    for (const kayit of [...medicines, ...reminderTimes]) {
      expect(Date.parse(kayit.updatedAt ?? '')).toBeGreaterThanOrEqual(onceki);
    }
  });

  it('KORUMA (eski kodda da gecer; regresyon kilidi DEGIL): tombstone gelecekte kalsa bile damga tombstone+1ms olur (silme kazanmaz)', async () => {
    const gelecek = new Date(Date.now() + 60_000).toISOString();
    useMedicineStore.setState({
      deletions: { medicines: { 'yedek-1': gelecek }, reminderTimes: {} },
    });

    await useMedicineStore.getState().restoreFromBackup(yedek());

    const med = useMedicineStore.getState().medicines[0];
    expect(med.updatedAt > gelecek).toBe(true);
  });

  it('ASIL REGRESYON: tombstone\'suz ve ESKI updatedAt\'li kayit da "simdi" damgasi alir; buluttaki daha yeni kopya onu ezemez', async () => {
    // Eski kod damgayi YALNIZCA tombstone varsa degistiriyordu (`isDeleted ?
    // resurrectionStamp : kayit`): tombstone'suz kayit yedegin 10 gun onceki
    // damgasini korur, 1 gun onceki bulut kopyasi sonraki `syncFromCloud`da
    // geri yuklenen surumu ezerdi. Bu test o (kosullu) eski kodda BASARISIZ olur.
    const yedekDamgasi = gunOnce(10);
    const bulutDamgasi = gunOnce(1);
    const onceki = Date.now();

    await useMedicineStore
      .getState()
      .restoreFromBackup(yedek({ medicines: [gercekIlac('yedek-1', yedekDamgasi)] }));

    const { medicines, deletions } = useMedicineStore.getState();
    expect(deletions.medicines['yedek-1']).toBeUndefined(); // tombstone YOK
    expect(medicines[0].updatedAt).not.toBe(yedekDamgasi);
    expect(Date.parse(medicines[0].updatedAt)).toBeGreaterThanOrEqual(onceki);

    const bulutKopyasi = { ...gercekIlac('yedek-1', bulutDamgasi), name: 'Bulutta duzenlenmis' };
    const birlesim = mergeMedicinesByUpdatedAt(medicines, [bulutKopyasi]);
    expect(birlesim[0].name).toBe('Ilac yedek-1'); // geri yuklenen surum KAZANDI
  });

  it('giris yapilmis kullanicida geri yukleme sonrasi buluta senkron tetiklenir', async () => {
    useMedicineStore.setState({ userId: 'kullanici-1' });
    (uploadAllDataToCloud as jest.Mock).mockClear();

    await useMedicineStore.getState().restoreFromBackup(yedek());
    await jest.advanceTimersByTimeAsync(0);

    expect(uploadAllDataToCloud).toHaveBeenCalledTimes(1);
    const [uid, yuklenen] = (uploadAllDataToCloud as jest.Mock).mock.calls[0];
    expect(uid).toBe('kullanici-1');
    expect(yuklenen.medicines.map((m: Medicine) => m.id)).toEqual(['yedek-1']);
  });

  it('userId yoksa (misafir/cikis) senkron tetiklenmez; gecersiz yedekte de tetiklenmez', async () => {
    (uploadAllDataToCloud as jest.Mock).mockClear();
    useMedicineStore.setState({ userId: null });
    await useMedicineStore.getState().restoreFromBackup(yedek());
    await jest.advanceTimersByTimeAsync(0);
    expect(uploadAllDataToCloud).not.toHaveBeenCalled();

    useMedicineStore.setState({ userId: 'kullanici-1' });
    await useMedicineStore
      .getState()
      .restoreFromBackup(yedek({ medicines: [{ id: 'x' } as unknown as Medicine] }));
    await jest.advanceTimersByTimeAsync(0);
    expect(uploadAllDataToCloud).not.toHaveBeenCalled();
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

  it('ASIL REGRESYON: geri yuklenen ayarlar settingsUpdatedAt: simdi alir (bayat damga bulut birlestirmesinde kaybetmesin)', async () => {
    const onceki = Date.now();
    const bayat = '2020-01-01T00:00:00.000Z';

    // Yedegin kendi damgasi bayat; importData bunu KORUMAZ, "simdi" yazar.
    await useMedicineStore
      .getState()
      .restoreFromBackup(
        yedek({ settings: { ...yedekAyarlari, settingsUpdatedAt: bayat } as UserSettings })
      );

    const { settings } = useMedicineStore.getState();
    expect(settings.settingsUpdatedAt).not.toBe(bayat);
    expect(Date.parse(settings.settingsUpdatedAt ?? '')).toBeGreaterThanOrEqual(onceki);
  });

  it("importData damgasiz ayarlarla da settingsUpdatedAt damgalar (restoreFromBackup'a bagimli degil)", () => {
    const onceki = Date.now();

    expect(useMedicineStore.getState().importData(yedek())).toBe(true);

    expect(
      Date.parse(useMedicineStore.getState().settings.settingsUpdatedAt ?? '')
    ).toBeGreaterThanOrEqual(onceki);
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

/**
 * Bakicinin "Hasta aldi" dokumani bulutta SUNUCU zaman damgasiyla durur
 * (`serverTimestamp()` -> Firestore Timestamp) ve `reminderTimeId` tasimaz.
 * Yerel kayit bununla ICERIK olarak ayni kalmali; aksi halde `decideCloudWrite`
 * 'write' der ve `batch.set` (birlestirme yok) dokumani ezip sunucu zamanini
 * kalici siler.
 */
describe('bakici logu: geri yukleme / persist sonrasi bulut dokumaniyla ayni icerik', () => {
  const SUNUCU_ZAMANI_MS = 1766131501123;

  const bulutDokumani = () => ({
    id: 'log-bakici',
    medicineId: '',
    medicineName: 'Aspirin',
    scheduledTime: '2025-12-19T08:00:00.000Z',
    status: 'taken',
    takenAt: '2025-12-19T08:05:00.000Z',
    source: 'caregiver_action',
    actorUid: 'bakici-uid',
    createdAtServer: Timestamp.fromMillis(SUNUCU_ZAMANI_MS),
  });

  beforeEach(async () => {
    await useMedicineStore.getState().clearAllData();
  });

  it('ASIL REGRESYON: yedekten geri yuklenen bakici logu icin sonraki senkronda decideCloudWrite "skip-same" doner', async () => {
    // Yedek = hasta cihazinin diske yazdigi bicim: Timestamp JSON'a donusmus.
    const { createdAtServer, ...digerAlanlar } = bulutDokumani();
    const yedektekiLog = {
      ...digerAlanlar,
      createdAtServer: createdAtServer.toJSON(),
    } as unknown as MedicineLog;

    const ok = await useMedicineStore
      .getState()
      .restoreFromBackup(yedek({ medicineLogs: [yedektekiLog] }));

    expect(ok).toBe(true);
    const yerel = useMedicineStore.getState().medicineLogs[0];
    // Sunucu zamani ISO olarak KORUNUR, reminderTimeId UYDURULMAZ.
    expect(yerel.createdAtServer).toBe(new Date(SUNUCU_ZAMANI_MS).toISOString());
    expect('reminderTimeId' in yerel && yerel.reminderTimeId !== undefined).toBe(false);
    // Eski kodda: {reminderTimeId:'', createdAtServer yok} vs bulut -> 'write'.
    expect(decideCloudWrite(bulutDokumani(), yerel)).toBe('skip-same');
  });

  it("onceki surumun yedege yazdigi reminderTimeId:'' de ayni icerige iner", async () => {
    const eskiYedekLogu = {
      ...bulutDokumani(),
      reminderTimeId: '',
      createdAtServer: bulutDokumani().createdAtServer.toJSON(),
    } as unknown as MedicineLog;

    await useMedicineStore.getState().restoreFromBackup(yedek({ medicineLogs: [eskiYedekLogu] }));

    expect(decideCloudWrite(bulutDokumani(), useMedicineStore.getState().medicineLogs[0])).toBe(
      'skip-same'
    );
  });

  it('ASIL REGRESYON: normalizasyondan ONCE persist edilmis ham createdAtServer, rehidrasyonda (v2 -> v3 gocu) ISO olur', async () => {
    // Diskte kalmis eski state: Timestamp duz {seconds, nanoseconds, type} olarak.
    await AsyncStorage.setItem(
      STORAGE_KEYS.MEDICINE_STORAGE,
      JSON.stringify({
        state: {
          medicineLogs: [
            { ...bulutDokumani(), createdAtServer: bulutDokumani().createdAtServer.toJSON() },
          ],
        },
        version: 2,
      })
    );

    await useMedicineStore.persist.rehydrate();

    const yerel = useMedicineStore.getState().medicineLogs[0];
    expect(yerel.createdAtServer).toBe(new Date(SUNUCU_ZAMANI_MS).toISOString());
    // Gocten once: duz nesne != Timestamp -> her senkronda dokuman ezilirdi.
    expect(decideCloudWrite(bulutDokumani(), yerel)).toBe('skip-same');
  });
});
