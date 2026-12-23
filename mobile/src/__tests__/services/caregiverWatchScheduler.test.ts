/**
 * Bakıcının telefonuna kurulan "İlaç saati geldi" bildirimi (Firestore verisinden
 * kurulu bildirime uçtan uca): yalnız hastanın bugün alacağı dozlar için kurulur ve
 * doz alınınca ya da listeden düşünce iptal edilir.
 */

jest.mock('firebase/firestore', () => ({
  collection: jest.fn((_db, ...path: string[]) => path.join('/')),
  doc: jest.fn(),
  getDoc: jest.fn().mockResolvedValue({
    exists: () => true,
    data: () => ({ timeZone: 'Europe/Istanbul' }),
  }),
  query: jest.fn((path: string) => path),
  where: jest.fn(),
  getDocs: jest.fn(),
  getDocsFromServer: jest.fn(),
}));

jest.mock('../../config/firebase', () => ({
  db: {},
  auth: { currentUser: { uid: 'bakici' }, authStateReady: jest.fn().mockResolvedValue(undefined) },
}));

jest.mock('../../utils/logger', () => ({
  createScopedLogger: () => ({
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  }),
}));

jest.mock('../../utils/notifications', () => ({ scheduleMedicineNotification: jest.fn() }));

jest.mock('../../services/cloudFunctions', () => ({
  FUNCTIONS_REGION: 'europe-west1',
  getFunctionsInstance: jest.fn(),
  callFunction: jest.fn(),
}));

import notifee from '@notifee/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getDoc, getDocs, getDocsFromServer } from 'firebase/firestore';
import { auth } from '../../config/firebase';
import {
  cancelFormerPatientWatches,
  cancelWatchForTakenDose,
  resyncWatchesFromPush,
  syncCaregiverWatchSchedules,
} from '../../services/caregiverWatchScheduler';

type Row = Record<string, unknown>;
type Pending = {
  notification: { id: string; data: Record<string, string> };
  trigger: { timestamp: number };
};

/** Hastanın buluttaki verisi; `null` koleksiyon okunamıyor (izin kapalı / bağlantı yok). */
let cloud: Record<
  'medicines' | 'reminderTimes' | 'medicineLogs' | 'caregiverRelationships',
  Row[] | null
>;
/** Telefonda kurulu, henüz çalmamış bildirimler. */
let pending: Map<string, Pending>;

const PATIENT = { id: 'p1', name: 'Ayşe' };
const sync = (...patients: object[]) =>
  syncCaregiverWatchSchedules((patients.length ? patients : [PATIENT]) as never);
const pendingReminders = () =>
  [...pending.values()].map(({ notification }) => notification.data.reminderTimeId).sort();

const takenLog = (fields: Row = {}): Row => ({
  id: 'log-1',
  medicineId: 'gunluk',
  reminderTimeId: 'sabah',
  scheduledTime: '2026-12-23T08:00:00',
  status: 'taken',
  ...fields,
});
const takenPush = (fields: Row = {}) => ({
  type: 'caregiver_alert',
  patientId: 'p1',
  status: 'taken',
  medicineId: 'gunluk',
  medicineName: 'Günlük',
  reminderTimeId: 'sabah',
  doseTime: '2026-12-23T08:00:00',
  ...fields,
});

/** Süreç ölüp yeniden başlamış gibi: modülün belleği boş, telefondaki ve buluttaki veri aynı. */
function afterProcessRestart(): typeof import('../../services/caregiverWatchScheduler') {
  let scheduler!: typeof import('../../services/caregiverWatchScheduler');
  const shared = [
    '@notifee/react-native',
    '@react-native-async-storage/async-storage',
    'firebase/firestore',
    '../../config/firebase',
  ].map(name => [name, jest.requireMock(name)] as const);
  jest.isolateModules(() => {
    shared.forEach(([name, mocked]) => jest.doMock(name, () => mocked));
    scheduler = require('../../services/caregiverWatchScheduler');
  });
  return scheduler;
}

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  // 23 Aralık 2026 Çarşamba, İstanbul 06:00
  jest.useFakeTimers({ now: new Date('2026-12-23T03:00:00.000Z'), doNotFake: ['nextTick'] });

  cloud = {
    medicines: [
      { id: 'gunluk', name: 'Günlük', isActive: true, startDate: '2026-12-01T09:00:00.000Z' },
    ],
    reminderTimes: [
      { id: 'sabah', medicineId: 'gunluk', time: '08:00', isEnabled: true },
      { id: 'aksam', medicineId: 'gunluk', time: '20:00', isEnabled: true },
    ],
    medicineLogs: [],
    caregiverRelationships: [
      { id: 'r1', patientId: 'p1', caregiverId: 'bakici', patientName: 'Ayşe', status: 'active' },
    ],
  };
  for (const read of [getDocs, getDocsFromServer] as unknown as jest.Mock[]) {
    read.mockImplementation(async (path: string) => {
      const list = cloud[path.split('/').pop() as keyof typeof cloud];
      if (!list) throw new Error('permission-denied');
      return { docs: list.map(row => ({ id: row.id, data: () => row })) };
    });
  }

  pending = new Map();
  const mocked = notifee as unknown as Record<string, jest.Mock>;
  mocked.createTriggerNotification.mockImplementation(async (notification, trigger) => {
    pending.set(notification.id, { notification, trigger });
  });
  mocked.getTriggerNotificationIds.mockImplementation(async () => [...pending.keys()]);
  mocked.getTriggerNotifications.mockImplementation(async () => [...pending.values()]);
  mocked.cancelTriggerNotifications.mockImplementation(async (ids: string[]) => {
    ids.forEach(id => pending.delete(id));
  });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('syncCaregiverWatchSchedules', () => {
  it('kapalı hatırlatma, pasif ilaç ve günü olmayan ilaç için bildirim kurmaz', async () => {
    const startDate = '2026-12-01T09:00:00.000Z';
    cloud.medicines!.push(
      { id: 'pasif', name: 'Pasif', isActive: false, startDate },
      {
        id: 'haftalik',
        name: 'Haftalık',
        isActive: true,
        startDate,
        scheduleType: 'specific_days',
        specificDays: [1],
      }
    );
    cloud.reminderTimes = [
      { id: 'sabah', medicineId: 'gunluk', time: '08:00', isEnabled: true },
      { id: 'kapali', medicineId: 'gunluk', time: '20:00', isEnabled: false },
      { id: 'rt-pasif', medicineId: 'pasif', time: '09:00', isEnabled: true },
      { id: 'rt-haftalik', medicineId: 'haftalik', time: '10:00', isEnabled: true },
    ];

    await sync();

    expect(pendingReminders()).toEqual(['sabah']);
    expect([...pending.values()][0].trigger.timestamp).toBe(Date.parse('2026-12-23T05:00:00.000Z'));
  });

  it.each<[string, () => void, string[]]>([
    ['doz alındı', () => void (cloud.medicineLogs = [takenLog()]), ['aksam']],
    ['hatırlatma kapatıldı', () => void (cloud.reminderTimes![0].isEnabled = false), ['aksam']],
    ['hatırlatma silindi', () => void cloud.reminderTimes!.shift(), ['aksam']],
    ['ilaç pasifleştirildi', () => void (cloud.medicines![0].isActive = false), []],
    ['son ilaç silindi', () => void (cloud.medicines = []), []],
  ])('%s → kurulu bildirimi iptal eder, diğerlerine dokunmaz', async (_label, change, left) => {
    await sync();
    expect(pendingReminders()).toEqual(['aksam', 'sabah']);

    change();
    await sync();

    expect(pendingReminders()).toEqual(left);
  });

  it('hatırlatmanın saati değişince eski saatin bildirimi kalmaz', async () => {
    await sync();
    cloud.reminderTimes![0].time = '09:30';
    await sync();

    const times = [...pending.values()].map(({ notification }) => notification.data.doseTime);
    expect(times.sort()).toEqual(['2026-12-23T09:30:00', '2026-12-23T20:00:00']);
  });

  it('program okunamazsa kurulu bildirimlere dokunmaz', async () => {
    await sync();
    cloud.reminderTimes = null;
    await sync();

    expect(pendingReminders()).toEqual(['aksam', 'sabah']);
  });

  it('başka hastanın ve hastanın kendi alarmlarının bildirimlerine dokunmaz', async () => {
    await sync(PATIENT, { id: 'p2', name: 'Ali' });
    pending.set('alarm-gunluk-sabah', { notification: { id: 'x', data: {} } } as never);
    cloud.reminderTimes = [];
    await sync();

    const ids = [...pending.keys()];
    expect(ids.filter(id => id.startsWith('caregiver_watch_p1_'))).toEqual([]);
    expect(ids.filter(id => id.startsWith('caregiver_watch_p2_'))).toHaveLength(2);
    expect(ids).toContain('alarm-gunluk-sabah');
  });

  it('saati geçmiş doz için bildirim kurmaz (çalmış bildirim ikinci kez çalmasın)', async () => {
    // Süreç yeni başlamış olabilir: bakıcı bildirime dokunup uygulamayı açtı ya da
    // sessiz push uygulamayı arka planda uyandırdı. İstanbul 08:02.
    jest.setSystemTime(new Date('2026-12-23T05:02:00.000Z'));
    await sync();
    expect(pendingReminders()).toEqual(['aksam']);
  });

  it('saati gelmiş ama henüz çalmamış bildirimi iptal etmez', async () => {
    await sync();
    jest.setSystemTime(new Date('2026-12-23T05:00:01.000Z'));
    await sync();

    expect(pendingReminders()).toEqual(['aksam', 'sabah']);
  });

  it('eski bildirimler iptal edilemese de yeni dozların bildirimi kurulur', async () => {
    (notifee.getTriggerNotificationIds as jest.Mock).mockRejectedValueOnce(new Error('native'));
    await sync();
    expect(pendingReminders()).toEqual(['aksam', 'sabah']);
  });

  it('yanıtsız kalan okuma sonraki eşitlemeleri kilitlemez', async () => {
    (getDocs as jest.Mock).mockReturnValueOnce(new Promise(() => {}));
    const stuck = sync();
    await jest.advanceTimersByTimeAsync(60_000);
    await stuck;
    expect(pendingReminders()).toEqual([]);

    await sync();
    expect(pendingReminders()).toEqual(['aksam', 'sabah']);
  });

  it('üst üste gelen eşitlemelerde son durum kazanır', async () => {
    // İlk eşitleme eski veriyi okuyup yavaş kalırsa, iptal edilen bildirimi geri kurmamalı.
    let releaseSlowRead = () => {};
    const slowRead = new Promise<void>(resolve => (releaseSlowRead = resolve));
    const staleRows = {
      docs: cloud.reminderTimes!.map(r => ({ id: r.id, data: () => ({ ...r }) })),
    };
    const readCloud = (getDocs as jest.Mock).getMockImplementation()!;
    let reminderReads = 0;
    (getDocs as jest.Mock).mockImplementation(async (path: string) => {
      if (path.endsWith('/reminderTimes') && (reminderReads += 1) === 1) {
        await slowRead;
        return staleRows;
      }
      return readCloud(path);
    });

    const nextTurn = () =>
      new Promise(resolve => jest.requireActual('timers').setImmediate(resolve));

    const first = sync();
    await nextTurn(); // ilk eşitleme eski veriyi okumaya başladı
    cloud.reminderTimes = [];
    const second = sync();
    await nextTurn();
    releaseSlowRead();
    await Promise.all([first, second]);

    expect(pendingReminders()).toEqual([]);
  });
});

describe('cancelWatchForTakenDose (uygulama kapalıyken gelen "ilacını aldı" bildirimi)', () => {
  it('yalnız alınan dozun bildirimini iptal eder, buluta gitmez', async () => {
    await sync();
    (getDocs as jest.Mock).mockClear();

    await cancelWatchForTakenDose(takenPush());

    expect(pendingReminders()).toEqual(['aksam']);
    expect(getDocs).not.toHaveBeenCalled();
  });

  it('hatırlatma kimliği taşımayan eski kaydı ilaç ve saatle eşler', async () => {
    await sync();
    await cancelWatchForTakenDose(takenPush({ reminderTimeId: '' }));
    expect(pendingReminders()).toEqual(['aksam']);
  });

  it('hasta başka saat dilimindeyse dozun anını hastanın saatiyle eşler', async () => {
    (getDoc as jest.Mock).mockResolvedValueOnce({
      exists: () => true,
      data: () => ({ timeZone: 'Asia/Tokyo' }),
    });
    await sync(); // Tokyo'da öğlen: yalnız 20:00 dozu kaldı
    expect(pendingReminders()).toEqual(['aksam']);

    await cancelWatchForTakenDose(
      takenPush({ reminderTimeId: '', doseTime: '2026-12-23T11:00:00.000Z' })
    );
    expect(pendingReminders()).toEqual([]);
  });

  it.each([
    ['doz atlandı', takenPush({ status: 'skipped' })],
    ['dünkü doz bugün işlendi', takenPush({ doseTime: '2026-12-22T08:00:00' })],
    ['başka hastanın dozu', takenPush({ patientId: 'p2' })],
    ['başka ilacın dozu', takenPush({ medicineId: 'baska', reminderTimeId: 'baska' })],
    ['SOS', takenPush({ type: 'emergency_sos' })],
    ['veri yok', undefined],
  ])('%s → hiçbir bildirim iptal edilmez', async (_label, data) => {
    await sync();
    await cancelWatchForTakenDose(data);
    expect(pendingReminders()).toEqual(['aksam', 'sabah']);
  });

  it('doz kayıtları okunamıyorsa sonraki eşitleme iptal edilen bildirimi geri kurmaz', async () => {
    cloud.medicineLogs = null; // hasta geçmiş iznini kapatmış
    await sync();
    expect(pendingReminders()).toEqual(['aksam', 'sabah']);

    await cancelWatchForTakenDose(takenPush());
    await sync();
    expect(pendingReminders()).toEqual(['aksam']);
  });

  it('süreç ölse de alınan dozların bildirimi, sessiz "program değişti" mesajıyla geri kurulmaz', async () => {
    cloud.medicineLogs = null; // hasta geçmiş iznini kapatmış
    cloud.reminderTimes!.push({ id: 'gece', medicineId: 'gunluk', time: '22:00', isEnabled: true });
    await sync();

    // İki doz birlikte alındı: mesajlar aynı anda işlenir, kayıtları birbirini ezmemeli.
    await Promise.all([
      cancelWatchForTakenDose(takenPush()),
      cancelWatchForTakenDose(
        takenPush({ reminderTimeId: 'aksam', doseTime: '2026-12-23T20:00:00' })
      ),
    ]);
    await afterProcessRestart().resyncWatchesFromPush({
      type: 'caregiver_schedule_changed',
      patientId: 'p1',
    });

    expect(pendingReminders()).toEqual(['gece']);
  });

  it('dünkü "aldı" mesajı aynı hatırlatmanın bugünkü bildirimini engellemez', async () => {
    cloud.medicineLogs = null;
    await sync();
    await cancelWatchForTakenDose(takenPush());

    jest.setSystemTime(new Date('2026-12-24T03:00:00.000Z'));
    await sync();
    expect(pendingReminders()).toEqual(['aksam', 'sabah']);
  });

  it('telefonun deposu hata verse de alınan dozun bildirimi iptal edilir, diğerleri kurulur', async () => {
    cloud.medicineLogs = null;
    await sync();
    (AsyncStorage.mergeItem as jest.Mock).mockRejectedValueOnce(new Error('disk'));
    await cancelWatchForTakenDose(takenPush());
    expect(pendingReminders()).toEqual(['aksam']);

    pending.clear();
    (AsyncStorage.getItem as jest.Mock).mockRejectedValueOnce(new Error('disk'));
    await sync();
    expect(pendingReminders()).toContain('aksam');
  });

  it('çıkışta silinen bildirimler yeniden girişte, doz kayıtları okunamasa da kurulur', async () => {
    cloud.medicineLogs = null;
    await sync();
    pending.clear(); // çıkış yapıldı: bütün bildirimler silinir
    await sync();
    expect(pendingReminders()).toEqual(['aksam', 'sabah']);
  });

  it('bildirim kitaplığı hata verse de fırlatmaz (push yine gösterilmeli)', async () => {
    (notifee.getTriggerNotifications as jest.Mock).mockRejectedValueOnce(new Error('native'));
    await expect(cancelWatchForTakenDose(takenPush())).resolves.toBeUndefined();
  });
});

describe('resyncWatchesFromPush (uygulama kapalıyken gelen sessiz "program değişti" mesajı)', () => {
  const push = (fields: Row = {}) => ({
    type: 'caregiver_schedule_changed',
    patientId: 'p1',
    ...fields,
  });

  it('kapatılan hatırlatmanın bildirimini iptal eder; mesaj ekranda gösterilmez', async () => {
    await sync();
    cloud.reminderTimes![0].isEnabled = false;

    await expect(resyncWatchesFromPush(push())).resolves.toBe(true);

    expect(auth.authStateReady).toHaveBeenCalled(); // soğuk açılışta oturum beklenir
    expect(pendingReminders()).toEqual(['aksam']);
  });

  it('saati değişen dozu yeni saatine kurar, hastanın adını korur', async () => {
    await sync();
    cloud.reminderTimes![0].time = '09:30';
    await resyncWatchesFromPush(push());

    const moved = [...pending.values()].find(p => p.notification.data.reminderTimeId === 'sabah')!;
    expect(moved.notification.data).toMatchObject({
      doseTime: '2026-12-23T09:30:00',
      patientName: 'Ayşe',
    });
  });

  it.each<[string, () => void]>([
    ['ilişki bitmiş ya da hasta hesabını silmiş', () => void (cloud.caregiverRelationships = [])],
    [
      'hasta program iznini kapatmış',
      () => {
        cloud.caregiverRelationships![0].canViewSchedule = false;
        cloud.medicines = null;
      },
    ],
  ])('%s → o hastanın bildirimleri silinir', async (_label, arrange) => {
    await sync();
    arrange();
    await expect(resyncWatchesFromPush(push())).resolves.toBe(true);
    expect(pendingReminders()).toEqual([]);
  });

  it.each<[string, () => void, Row]>([
    ['takip edilmeyen hasta', () => {}, push({ patientId: 'yabanci' })],
    ['ilişki okunamıyor', () => void (cloud.caregiverRelationships = null), push()],
    ['program okunamıyor', () => void (cloud.medicines = null), push()],
  ])('%s → kurulu bildirimlere dokunmaz, mesajı yine göstermez', async (_label, arrange, data) => {
    await sync();
    cloud.reminderTimes![0].isEnabled = false;
    arrange();
    await expect(resyncWatchesFromPush(data)).resolves.toBe(true);
    expect(pendingReminders()).toEqual(['aksam', 'sabah']);
  });

  it('oturum yoksa ya da açılamazsa sessizce biter', async () => {
    await sync();
    (getDocs as jest.Mock).mockClear();
    (auth.authStateReady as jest.Mock).mockRejectedValueOnce(new Error('auth'));
    await expect(resyncWatchesFromPush(push())).resolves.toBe(true);

    Object.assign(auth, { currentUser: null });
    await expect(resyncWatchesFromPush(push())).resolves.toBe(true);
    Object.assign(auth, { currentUser: { uid: 'bakici' } });
    expect(getDocs).not.toHaveBeenCalled();
  });

  it.each([undefined, takenPush(), { type: 'emergency_sos' }])(
    'başka mesajlara karışmaz (%#)',
    async data => {
      await expect(resyncWatchesFromPush(data)).resolves.toBe(false);
    }
  );
});

describe('cancelFormerPatientWatches (ilişkisi biten hastanın kurulu bildirimleri)', () => {
  const OTHER = { id: 'p2', name: 'Can' };
  const relationTo = (patientId: string, fields: Row = {}): Row => ({
    id: `${patientId}__bakici`,
    patientId,
    caregiverId: 'bakici',
    status: 'active',
    ...fields,
  });
  const pendingPatients = () => [
    ...new Set([...pending.values()].map(({ notification }) => notification.data.patientId)),
  ];

  it('yalnız artık izlenmeyen hastanınkileri siler; hastanın kendi alarmına dokunmaz', async () => {
    await sync(PATIENT, OTHER);
    pending.set('gunluk-sabah', {
      notification: { id: 'gunluk-sabah', data: { patientId: 'kendi-alarmi' } },
      trigger: { timestamp: 0 },
    });
    cloud.caregiverRelationships = [relationTo('p2')];

    await cancelFormerPatientWatches('bakici');
    expect(pendingPatients()).toEqual(['p2', 'kendi-alarmi']);
  });

  it.each([{ canViewSchedule: false }, { permissions: { canViewSchedule: false } }])(
    'program iznini kapatan hastanınkileri siler (%j)',
    async fields => {
      await sync(PATIENT, OTHER);
      cloud.caregiverRelationships = [relationTo('p1', fields), relationTo('p2')];
      await cancelFormerPatientWatches('bakici');
      expect(pendingPatients()).toEqual(['p2']);
    }
  );

  it('çevrimdışıyken hiçbirini silmez: SDK önbellekten boş liste döner', async () => {
    await sync();
    (getDocs as jest.Mock).mockResolvedValue({ docs: [], metadata: { fromCache: true } });
    (getDocsFromServer as jest.Mock).mockRejectedValue(new Error('unavailable'));

    await expect(cancelFormerPatientWatches('bakici')).resolves.toBeUndefined();
    expect(pendingReminders()).toEqual(['aksam', 'sabah']);
  });

  it('kurulu bildirim yoksa buluta gitmez', async () => {
    await cancelFormerPatientWatches('bakici');
    expect(getDocsFromServer).not.toHaveBeenCalled();
  });

  it('ilişki biterken süren eşitlemenin kurduğu bildirim de silinir', async () => {
    let answer!: () => void;
    const answered = new Promise<void>(resolve => (answer = resolve));
    const read = (getDocs as jest.Mock).getMockImplementation()!;
    (getDocs as jest.Mock).mockImplementation(async (path: string) => {
      const result = await read(path);
      await answered;
      return result;
    });
    const running = sync();
    cloud.caregiverRelationships = [];
    const cleanup = cancelFormerPatientWatches('bakici');
    answer();
    await Promise.all([running, cleanup]);
    expect(pendingReminders()).toEqual([]);
  });

  it('liste okunurken eklenen hastanın bildirimi silinmez', async () => {
    await sync();
    (getDocsFromServer as jest.Mock).mockImplementationOnce(async () => {
      await sync(OTHER); // okuma yanıtlanırken yeni hasta eklendi
      return { docs: [{ id: 'r1', data: () => relationTo('p1') }] };
    });
    await cancelFormerPatientWatches('bakici');
    expect(pendingPatients()).toEqual(['p1', 'p2']);
  });
});
