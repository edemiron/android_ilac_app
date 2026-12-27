/* global setImmediate */
/**
 * Eşitleme rızası yokken sağlık verisi buluta gitmez; alarm ve doz takibi AYNEN çalışır.
 *
 * Gerçek `medicineStore`, `firestoreSync`, bakıcı bildirimi ve kuyruk kullanılır; yalnız
 * Firestore SDK'sı ile bildirim katmanı taklittir. Yani "hiç yazılmadı" iddiası ağ
 * sınırında ölçülür.
 */
const mockFirestore = {
  setDoc: jest.fn().mockResolvedValue(undefined),
  updateDoc: jest.fn().mockResolvedValue(undefined),
  deleteDoc: jest.fn().mockResolvedValue(undefined),
  getDoc: jest.fn().mockResolvedValue({ exists: () => false, data: () => undefined }),
  getDocs: jest.fn().mockResolvedValue({ docs: [], empty: true, forEach: () => undefined }),
  batchSet: jest.fn(),
  batchCommit: jest.fn().mockResolvedValue(undefined),
  batchDelete: jest.fn(),
  getCount: jest.fn(),
};
jest.mock('firebase/firestore', () => ({
  collection: (...parts: unknown[]) => ({ path: parts.slice(1).join('/') }),
  doc: (...parts: unknown[]) => ({ path: parts.slice(1).join('/') }),
  query: (ref: unknown) => ref,
  where: jest.fn(),
  setDoc: (...a: unknown[]) => mockFirestore.setDoc(...a),
  updateDoc: (...a: unknown[]) => mockFirestore.updateDoc(...a),
  deleteDoc: (...a: unknown[]) => mockFirestore.deleteDoc(...a),
  getDoc: (...a: unknown[]) => mockFirestore.getDoc(...a),
  getDocs: (...a: unknown[]) => mockFirestore.getDocs(...a),
  getCountFromServer: (...a: unknown[]) => mockFirestore.getCount(...a),
  deleteField: () => 'DELETE',
  serverTimestamp: () => 'NOW',
  writeBatch: () => ({
    set: mockFirestore.batchSet,
    delete: mockFirestore.batchDelete,
    commit: mockFirestore.batchCommit,
  }),
  Timestamp: { now: () => ({ seconds: 0, nanoseconds: 0 }) },
}));
jest.mock('../../config/firebase', () => ({ db: {}, auth: { currentUser: { uid: 'user-a' } } }));
jest.mock('react-native/Libraries/BatchedBridge/NativeModules', () => ({}));
jest.mock('react-native/Libraries/AppState/AppState', () => ({
  __esModule: true,
  default: { currentState: 'active', addEventListener: jest.fn(() => ({ remove: jest.fn() })) },
}));
jest.mock('../../services/widgetService', () => ({
  updateWidgetData: jest.fn().mockResolvedValue(undefined),
}));
const mockGetCaregivers = jest.fn();
jest.mock('../../services/caregiverService', () => ({
  getCaregivers: (...a: unknown[]) => mockGetCaregivers(...a),
  updateCaregiverFcmToken: jest.fn(),
}));
jest.mock('expo-notifications', () => ({ setNotificationHandler: jest.fn() }), { virtual: true });
jest.mock('@react-native-firebase/messaging', () => ({ __esModule: true, default: jest.fn() }), {
  virtual: true,
});
jest.mock('@react-native-community/netinfo', () => ({
  __esModule: true,
  default: { addEventListener: jest.fn(() => jest.fn()) },
}));
const mockSchedule = jest.fn();
const mockCancel = jest.fn();
jest.mock('../../utils/notifications', () => ({
  ...jest.requireActual('../../utils/notifications'),
  scheduleMedicineNotification: (...a: unknown[]) => {
    mockSchedule(...a);
    return Promise.resolve('n');
  },
  cancelMedicineNotifications: (...a: unknown[]) => {
    mockCancel(...a);
    return Promise.resolve();
  },
}));

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as sync from '../../services/firestoreSync';
import { notifyCaregiversAboutMedicineStatus } from '../../services/caregiverNotificationService';
import { decideConsent, deleteCloudCopy } from '../../services/consentActions';
import {
  CONSENT_STORAGE_KEY,
  __reloadConsentsForTests,
  getConsentStatus,
  setConsent,
} from '../../stores/consentStore';
import { useMedicineStore } from '../../stores/medicineStore';
import { getSyncQueue } from '../../utils/syncQueue';
import { clearOutbox, enqueueOutbox, getOutboxSize } from '../../utils/outboxStore';
import { startOutboxFlusher, stopOutboxFlusher } from '../../utils/outboxFlusher';
import type { Medicine, MedicineLog, ReminderTime, UserSettings } from '../../types';

const USER = 'user-a';
const settle = async () => {
  for (let i = 0; i < 20; i += 1) await new Promise(resolve => setImmediate(resolve));
};
const writes = () => [
  ...mockFirestore.setDoc.mock.calls,
  ...mockFirestore.updateDoc.mock.calls,
  ...mockFirestore.deleteDoc.mock.calls,
  ...mockFirestore.batchCommit.mock.calls,
];
const reads = () => [...mockFirestore.getDoc.mock.calls, ...mockFirestore.getDocs.mock.calls];

const medicine = {
  id: 'm1',
  name: 'Parol',
  dosage: '500 mg',
  updatedAt: '2026-12-01T00:00:00.000Z',
  imageUri: 'file://foto.jpg',
  imageStoragePath: 'eski/yol.jpg',
} as unknown as Medicine;
const doseLog = {
  id: 'l1',
  medicineId: 'm1',
  reminderTimeId: 'r1',
  scheduledTime: new Date().toISOString(),
  status: 'taken',
} as unknown as MedicineLog;
const deletions = { medicines: { x: new Date().toISOString() }, reminderTimes: {} };

const GATED: Record<string, () => Promise<unknown>> = {
  syncMedicinesToCloud: () => sync.syncMedicinesToCloud(USER, [medicine]),
  saveMedicineToCloud: () => sync.saveMedicineToCloud(USER, medicine),
  deleteMedicineFromCloud: () => sync.deleteMedicineFromCloud(USER, 'm1'),
  syncReminderTimesToCloud: () =>
    sync.syncReminderTimesToCloud(USER, [{ id: 'r1', time: '08:00' } as unknown as ReminderTime]),
  syncMedicineLogsToCloud: () => sync.syncMedicineLogsToCloud(USER, [doseLog]),
  saveMedicineLogToCloud: () => sync.saveMedicineLogToCloud(USER, doseLog),
  syncSettingsToCloud: () => sync.syncSettingsToCloud(USER, { alarmVolume: 50 }),
  syncDeletionsToCloud: () => sync.syncDeletionsToCloud(USER, deletions),
  uploadAllDataToCloud: () =>
    sync.uploadAllDataToCloud(USER, {
      medicines: [medicine],
      reminderTimes: [],
      medicineLogs: [doseLog],
      settings: { alarmVolume: 50 } as UserSettings,
      deletions,
    }),
  downloadAllDataFromCloud: () => sync.downloadAllDataFromCloud(USER),
};
/** Rızadan bağımsız olanlar ve nedeni. */
const UNGATED = [
  'deleteAllUserData', // rızasını geri alan kişi verisini silebilmeli
  'hasCloudCopy', // yalnız sayar; silme sorusunu sorabilmek için gerekir
  'normalizeCloudMedicineLog', // saf dönüşüm
  // Yalnız `downloadAllDataFromCloud` çağırır:
  'getMedicinesFromCloud',
  'getReminderTimesFromCloud',
  'getMedicineLogsFromCloud',
  'getSettingsFromCloud',
  'getDeletionsFromCloud',
];

beforeEach(async () => {
  await clearOutbox();
  await AsyncStorage.clear();
  __reloadConsentsForTests();
  useMedicineStore.setState({
    medicines: [],
    reminderTimes: [],
    medicineLogs: [],
    lastSyncAt: null,
    userId: null,
  });
  useMedicineStore.getState().setUserId(USER);
  mockFirestore.getDocs.mockResolvedValue({ docs: [], empty: true, forEach: () => undefined });
  mockGetCaregivers.mockResolvedValue([
    { id: 'rel', caregiverId: 'bakici-1', status: 'active', patientName: 'Ayşe' },
  ]);
  await settle();
  jest.clearAllMocks();
});

describe('firestoreSync rıza kapısı', () => {
  it('dışa açık her fonksiyon ya kapılıdır ya da gerekçesiyle istisnadır', () => {
    const exported = Object.entries(sync)
      .filter(([, value]) => typeof value === 'function')
      .map(([name]) => name)
      .sort();
    expect(exported).toEqual([...Object.keys(GATED), ...UNGATED].sort());
  });

  it.each(Object.keys(GATED))('%s: karar yokken Firestore çağrısı yok', async name => {
    await GATED[name]();
    expect(writes()).toHaveLength(0);
    expect(reads()).toHaveLength(0);
  });

  it.each(Object.keys(GATED))('%s: rıza geri alınınca Firestore çağrısı yok', async name => {
    await setConsent('cloudSync', USER, true);
    await setConsent('cloudSync', USER, false);
    await GATED[name]();
    expect(writes()).toHaveLength(0);
    expect(reads()).toHaveLength(0);
  });

  it.each(Object.keys(GATED))('%s: rıza varken çalışır', async name => {
    await setConsent('cloudSync', USER, true);
    await GATED[name]();
    expect(writes().length + reads().length).toBeGreaterThan(0);
  });

  it('yazılmayan ilacın fotoğraf bilgisi telefonda silinmez', async () => {
    expect(await sync.saveMedicineToCloud(USER, medicine)).toMatchObject({
      updatedAt: medicine.updatedAt,
      localImageUri: 'file://foto.jpg',
      imageStoragePath: 'eski/yol.jpg',
      clearLocalImage: false,
    });
  });

  it('hesaptaki veriyi silmek rızaya bağlı değildir', async () => {
    await sync.deleteAllUserData(USER);
    expect(mockFirestore.deleteDoc).toHaveBeenCalled();
  });
});

describe('ilaç ve doz akışı', () => {
  /** Aynı kullanım senaryosu; dönen değer telefonda görülen sonuçtur. */
  const runScenario = async () => {
    const store = useMedicineStore.getState();
    const id = store.addMedicine({
      name: 'Parol',
      dosage: '500 mg',
      frequency: 2,
      form: 'tablet',
      color: '#fff',
      isCritical: false,
      stockEnabled: true,
      stockCount: 10,
      startDate: '2026-01-01T00:00:00.000Z',
    } as never);
    const times = useMedicineStore.getState().getReminderTimesForMedicine(id);
    const at = new Date();
    at.setSeconds(0, 0);
    store.logMedicineTaken(times[0].id, at.toISOString(), id);
    store.logMedicineSkipped(times[1].id, at.toISOString(), id);
    await settle();
    const state = useMedicineStore.getState();
    return {
      medicines: state.medicines.map(m => [m.name, m.stockCount]),
      times: times.map(t => t.time),
      logs: state.medicineLogs.map(l => l.status).sort(),
      scheduled: mockSchedule.mock.calls.map(([m, t]) => [m.name, t.time]).sort(),
      cancelled: mockCancel.mock.calls.length,
    };
  };

  it('rıza yokken: doz kaydı ve alarmlar rızalı durumla AYNI, bulutta hiçbir şey yok', async () => {
    const without = await runScenario();
    expect(writes()).toHaveLength(0);
    expect(reads()).toHaveLength(0);
    expect(await getOutboxSize()).toBe(0);
    expect(without.logs).toEqual(['skipped', 'taken']);
    expect(without.scheduled.length).toBeGreaterThan(0);

    useMedicineStore.setState({ medicines: [], reminderTimes: [], medicineLogs: [] });
    jest.clearAllMocks();
    await setConsent('cloudSync', USER, true);
    const withConsent = await runScenario();
    expect(writes().length).toBeGreaterThan(0);
    expect(withConsent).toEqual(without);
  });

  it('rıza yokken "eşitlendi" bilgisi yazılmaz', async () => {
    await useMedicineStore.getState().syncToCloud();
    await useMedicineStore.getState().syncFromCloud();
    expect(useMedicineStore.getState().lastSyncAt).toBeNull();
    expect(useMedicineStore.getState().isSyncing).toBe(false);
  });

  it('rıza verilince bekleyen veri hemen eşitlenir', async () => {
    await runScenario();
    expect(writes()).toHaveLength(0);
    await decideConsent('cloudSync', USER, true);
    await settle();
    const paths = mockFirestore.batchSet.mock.calls.map(([ref]) => (ref as { path: string }).path);
    expect(paths.length).toBeGreaterThan(0);
    expect(useMedicineStore.getState().lastSyncAt).not.toBeNull();
  });

  it('bulutta eski kayıt varken rıza verilince telefondaki yeni ilaç da yüklenir', async () => {
    await runScenario();
    const localId = useMedicineStore.getState().medicines[0].id;
    mockFirestore.getDocs.mockImplementation(async (ref: { path: string }) => {
      const docs = ref.path.endsWith('/medicines')
        ? [{ id: 'eski', ref: { path: 'eski' }, data: () => ({ ...medicine, id: 'eski' }) }]
        : [];
      return { docs, empty: docs.length === 0, forEach: docs.forEach.bind(docs) };
    });
    await decideConsent('cloudSync', USER, true);
    await settle();
    const ids = useMedicineStore.getState().medicines.map(m => m.id);
    expect(ids.sort()).toEqual([localId, 'eski'].sort());
    const paths = mockFirestore.batchSet.mock.calls.map(([ref]) => (ref as { path: string }).path);
    expect(paths.some(path => path.endsWith(localId))).toBe(true);
  });

  it('rıza sonrası indirme başarısızsa birleştirilmemiş veri buluta yazılmaz', async () => {
    await runScenario();
    mockFirestore.getDocs.mockRejectedValue(new Error('ağ yok'));
    await decideConsent('cloudSync', USER, true);
    await settle();
    expect(writes()).toHaveLength(0);
    expect(useMedicineStore.getState().syncError).toBe('ağ yok');
  });

  it('verileri temizlemek rızayı da sıfırlar', async () => {
    await setConsent('cloudSync', USER, true);
    await useMedicineStore.getState().clearAllData();
    expect(getConsentStatus('cloudSync', USER)).toBe('undecided');
    expect(await AsyncStorage.getItem(CONSENT_STORAGE_KEY)).toBeNull();
  });
});

describe('buluttaki kopyayı silme', () => {
  const count = (value: number) => ({ data: () => ({ count: value }) });
  /** Bulutta her koleksiyonda bir belge vardır; silinince sayım sıfırlanır. */
  const cloudHasRecords = () => {
    const ref = (path: string) => ({ docs: [{ ref: { path: `${path}/1` } }] });
    mockFirestore.getDocs.mockImplementation(async (r: { path: string }) => ref(r.path));
    mockFirestore.getCount.mockImplementation(async () =>
      count(mockFirestore.batchDelete.mock.calls.length > 0 ? 0 : 1)
    );
  };
  const deleted = () => [
    ...mockFirestore.batchDelete.mock.calls.map(([r]) => (r as { path: string }).path),
    ...mockFirestore.deleteDoc.mock.calls.map(([r]) => (r as { path: string }).path),
  ];

  beforeEach(async () => {
    await setConsent('cloudSync', USER, false);
    cloudHasRecords();
  });

  it('buluttaki kayıtlar silinir; telefondaki ilaç, doz ve alarm kalır', async () => {
    useMedicineStore.setState({
      medicines: [medicine],
      medicineLogs: [doseLog],
      lastSyncAt: '2026-12-01T00:00:00.000Z',
    });
    await deleteCloudCopy(USER);
    expect(deleted().map(path => path.split('/')[2])).toEqual([
      'medicines',
      'reminderTimes',
      'medicineLogs',
      'settings',
    ]);
    const state = useMedicineStore.getState();
    expect(state.medicines).toEqual([medicine]);
    expect(state.medicineLogs).toEqual([doseLog]);
    expect(state.lastSyncAt).toBeNull();
    expect(state.userId).toBe(USER);
    expect(mockCancel).not.toHaveBeenCalled();
  });

  it('eşitleme açıksa silmez', async () => {
    await setConsent('cloudSync', USER, true);
    await expect(deleteCloudCopy(USER)).rejects.toThrow('Bulut eşitlemesi açık');
    expect(deleted()).toHaveLength(0);
  });

  it('bağlantı yokken "silindi" demez', async () => {
    mockFirestore.getCount.mockRejectedValue(new Error('unavailable'));
    await expect(deleteCloudCopy(USER)).rejects.toThrow('unavailable');
    expect(deleted()).toHaveLength(0);
  });

  it('sunucuda kayıt kaldıysa hata verir', async () => {
    mockFirestore.getCount.mockResolvedValue(count(1));
    await expect(deleteCloudCopy(USER)).rejects.toThrow('tümüyle silinemedi');
  });

  it('süren yükleme bitmeden silmez: silinenler geri yazılamaz', async () => {
    let finishUpload = () => undefined as void;
    const upload = getSyncQueue().enqueue(
      () => new Promise<void>(resolve => (finishUpload = resolve))
    );
    const deletion = deleteCloudCopy(USER);
    await settle();
    expect(deleted()).toHaveLength(0);
    finishUpload();
    await Promise.all([upload, deletion]);
    expect(deleted().length).toBeGreaterThan(0);
  });
});

describe('bakıcıya doz bildirimi', () => {
  const notify = () =>
    notifyCaregiversAboutMedicineStatus(USER, 'Parol', '2026-12-27T08:00:00', 'taken');

  it('rıza yokken bakıcı okunmaz, uyarı yazılmaz, kuyruğa alınmaz', async () => {
    await notify();
    expect(mockGetCaregivers).not.toHaveBeenCalled();
    expect(writes()).toHaveLength(0);
    expect(await getOutboxSize()).toBe(0);
  });

  it('rıza varken bakıcıya yazılır', async () => {
    await setConsent('cloudSync', USER, true);
    await notify();
    expect(mockFirestore.setDoc).toHaveBeenCalledTimes(1);
  });
});

describe('bekleyen yazma kuyruğu', () => {
  /** Uygulama açılışındaki teslim denemesi. */
  const flushOutbox = async () => {
    startOutboxFlusher();
    await settle();
    stopOutboxFlusher();
  };
  const enqueueBoth = async () => {
    await enqueueOutbox('medicineLog', 'l1', { userId: USER, medicineLog: doseLog });
    await enqueueOutbox('caregiverAlert', 'a1', {
      caregiverId: 'bakici-1',
      alertId: 'a1',
      alertData: { patientId: USER, medicineName: 'Parol' },
    });
  };

  it('rıza geri alındıysa bekleyenler GÖNDERİLMEDEN düşürülür', async () => {
    await enqueueBoth();
    await setConsent('cloudSync', USER, false);
    await flushOutbox();
    expect(writes()).toHaveLength(0);
    expect(await getOutboxSize()).toBe(0);
  });

  it('karar henüz yoksa bekleyenler gönderilmez ama KAYBOLMAZ', async () => {
    await enqueueBoth();
    await flushOutbox();
    expect(writes()).toHaveLength(0);
    expect(await getOutboxSize()).toBe(2);
  });

  it('rıza varken teslim edilir', async () => {
    await enqueueBoth();
    await setConsent('cloudSync', USER, true);
    await flushOutbox();
    expect(mockFirestore.setDoc).toHaveBeenCalledTimes(2);
    expect(await getOutboxSize()).toBe(0);
  });
});
