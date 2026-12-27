/**
 * Bakıcı ekranlarında "bugün"ün HASTANIN saat diliminden hesaplanması —
 * `caregiverService.getPatientTimeZone` / `getPatientFullSchedule`.
 *
 * Sabit an: 2026-12-19 22:30 UTC = İstanbul 20 Aralık 01:30 = New York 19 Aralık 17:30.
 * Hasta İstanbul'daysa "bugün" 20 Aralık'tır; bakıcının (New York) günü 19 Aralık'tır.
 */

jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  doc: jest.fn(),
  getDoc: jest.fn().mockResolvedValue({ exists: () => false, data: () => ({}) }),
  setDoc: jest.fn().mockResolvedValue(undefined),
  updateDoc: jest.fn().mockResolvedValue(undefined),
  deleteDoc: jest.fn().mockResolvedValue(undefined),
  query: jest.fn(),
  where: jest.fn(),
  onSnapshot: jest.fn().mockReturnValue(() => {}),
  serverTimestamp: jest.fn(() => 'SERVER_TS'),
  getDocs: jest.fn(),
}));

jest.mock('../../utils/logger', () => ({
  createScopedLogger: () => ({
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  }),
}));

jest.mock('../../utils/notifications', () => ({
  scheduleMedicineNotification: jest.fn(),
}));

jest.mock('../../services/cloudFunctions', () => ({
  FUNCTIONS_REGION: 'europe-west1',
  getFunctionsInstance: jest.fn(),
  callFunction: jest.fn(),
}));

import { getDoc, getDocs } from 'firebase/firestore';
import { getPatientFullSchedule, getPatientTimeZone } from '../../services/caregiverService';
import { getLocalDateKey } from '../../domain/doseLog';

const NOW = new Date('2026-12-19T22:30:00.000Z');

const rows = (list: Array<Record<string, unknown>>) => ({
  docs: list.map(row => ({ id: row.id, data: () => row })),
});

/** `getPatientFullSchedule` önce ilaç, hatırlatma, log koleksiyonlarını okur (bu sırayla). */
function mockPatientData(logs: Array<Record<string, unknown>>) {
  (getDocs as jest.Mock)
    .mockResolvedValueOnce(rows([{ id: 'med-1', name: 'Aspirin' }]))
    .mockResolvedValueOnce(
      rows([
        { id: 'rt-am', medicineId: 'med-1', time: '08:00' },
        { id: 'rt-pm', medicineId: 'med-1', time: '20:00' },
      ])
    )
    .mockResolvedValueOnce(rows(logs));
}

function mockUserDoc(data: Record<string, unknown> | null) {
  (getDoc as jest.Mock).mockResolvedValueOnce({
    exists: () => data !== null,
    data: () => data ?? {},
  });
}

describe('bakıcı: hastanın saat dilimi', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    (getDoc as jest.Mock).mockResolvedValue({ exists: () => false, data: () => ({}) });
    jest.useFakeTimers({
      now: NOW,
      doNotFake: [
        'nextTick',
        'setImmediate',
        'clearImmediate',
        'setTimeout',
        'clearTimeout',
        'setInterval',
        'clearInterval',
        'queueMicrotask',
      ],
    });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('getPatientTimeZone', () => {
    it('users/{patientId}.timeZone geçerliyse döner', async () => {
      mockUserDoc({ timeZone: 'Europe/Istanbul' });
      await expect(getPatientTimeZone('p1')).resolves.toBe('Europe/Istanbul');
    });

    it.each([
      ['alan yok', { name: 'Ayşe' }],
      ['geçersiz ad', { timeZone: 'Mars/Olympus' }],
      ['metin değil', { timeZone: 3 }],
    ])('%s → null (bakıcı saat dilimine düşülür)', async (_label, data) => {
      mockUserDoc(data);
      await expect(getPatientTimeZone('p1')).resolves.toBeNull();
    });

    it('çevrimdışıyken son okunan saat dilimi korunur (dozlar bakıcının saatine kaymaz)', async () => {
      mockUserDoc({ timeZone: 'America/New_York' });
      await getPatientTimeZone('p1');
      (getDoc as jest.Mock).mockRejectedValueOnce(new Error('client is offline'));
      await expect(getPatientTimeZone('p1')).resolves.toBe('America/New_York');
    });

    it('belge yok / okuma hatası / boş kimlik → null, fırlatmaz', async () => {
      mockUserDoc(null);
      await expect(getPatientTimeZone('p1')).resolves.toBeNull();
      (getDoc as jest.Mock).mockRejectedValueOnce(new Error('permission-denied'));
      await expect(getPatientTimeZone('p1')).resolves.toBeNull();
      await expect(getPatientTimeZone('')).resolves.toBeNull();
    });
  });

  describe('getPatientFullSchedule', () => {
    it('hasta İstanbul (20 Aralık 01:30): "bugün" 20 Aralık; bugünün dozu alındı sayılır', async () => {
      mockUserDoc({ timeZone: 'Europe/Istanbul' });
      mockPatientData([
        {
          id: 'own-1',
          medicineId: 'med-1',
          reminderTimeId: 'rt-am',
          scheduledTime: '2026-12-20T08:00:00',
          status: 'taken',
        },
      ]);

      const schedule = await getPatientFullSchedule('p1');
      expect(schedule.patientTimeZone).toBe('Europe/Istanbul');
      expect(schedule.todayKey).toBe('2026-12-20');
      expect(schedule.todayCompletedCount).toBe(1);
      expect(schedule.todayTotalCount).toBe(2);
    });

    it('hasta New York (19 Aralık 17:30): aynı kayıt (20 Aralık) BUGÜNÜN dozu sayılmaz', async () => {
      mockUserDoc({ timeZone: 'America/New_York' });
      mockPatientData([
        {
          id: 'own-1',
          medicineId: 'med-1',
          reminderTimeId: 'rt-am',
          scheduledTime: '2026-12-20T08:00:00',
          status: 'taken',
        },
      ]);

      const schedule = await getPatientFullSchedule('p1');
      expect(schedule.todayKey).toBe('2026-12-19');
      expect(schedule.todayCompletedCount).toBe(0);
    });

    it('Z’li kayıt hastanın saat diliminde okunur (İstanbul 20 Aralık 00:00 = 21:00 UTC)', async () => {
      mockUserDoc({ timeZone: 'Europe/Istanbul' });
      (getDocs as jest.Mock)
        .mockResolvedValueOnce(rows([{ id: 'med-1', name: 'Aspirin' }]))
        .mockResolvedValueOnce(rows([{ id: 'rt-0', medicineId: 'med-1', time: '00:00' }]))
        .mockResolvedValueOnce(
          rows([
            {
              id: 'own-1',
              medicineId: 'med-1',
              reminderTimeId: 'rt-0',
              scheduledTime: '2026-12-19T21:00:00.000Z',
              status: 'taken',
            },
          ])
        );

      const schedule = await getPatientFullSchedule('p1');
      expect(schedule.todayCompletedCount).toBe(1);
    });

    it('bakıcı New York’ta, hasta İstanbul’da: bakıcının kaydı hastanın gününe çözülür', async () => {
      mockUserDoc({ timeZone: 'Europe/Istanbul' });
      mockPatientData([
        {
          // Bakıcı New York 19 Aralık 17:20'de (= İstanbul 20 Aralık 01:20) 08:00 dozunu işaretledi;
          // ofsetsiz metin bakıcının gününü (19 Aralık) taşır.
          id: 'cg-1',
          medicineId: 'med-1',
          reminderTimeId: 'rt-am',
          scheduledTime: '2026-12-19T08:00:00',
          takenAt: '2026-12-19T22:20:00.000Z',
          status: 'taken',
          source: 'caregiver_action',
        },
      ]);

      const schedule = await getPatientFullSchedule('p1');
      expect(schedule.todayKey).toBe('2026-12-20');
      expect(schedule.todayCompletedCount).toBe(1);
    });

    it('saat dilimi alanı YOKSA mevcut davranış: bakıcının cihaz günü, kayıtlar olduğu gibi', async () => {
      mockUserDoc({ name: 'Eski sürüm hasta' });
      const todayKey = getLocalDateKey(NOW);
      mockPatientData([
        {
          id: 'own-1',
          medicineId: 'med-1',
          reminderTimeId: 'rt-am',
          scheduledTime: `${todayKey}T08:00:00`,
          status: 'taken',
        },
      ]);

      const schedule = await getPatientFullSchedule('p1');
      expect(schedule.patientTimeZone).toBeNull();
      expect(schedule.todayKey).toBe(todayKey);
      expect(schedule.todayCompletedCount).toBe(1);
    });

    it('kullanıcı belgesi okunamazsa programı yine döndürür (saat dilimi null)', async () => {
      (getDoc as jest.Mock).mockRejectedValueOnce(new Error('offline'));
      mockPatientData([]);

      const schedule = await getPatientFullSchedule('p1');
      expect(schedule.patientTimeZone).toBeNull();
      expect(schedule.todayTotalCount).toBe(2);
    });
  });

  describe('getPatientFullSchedule: okunamayan program %100 sayılmaz', () => {
    const denied = () => Promise.reject(Object.assign(new Error(), { code: 'permission-denied' }));
    const offline = () => Promise.resolve({ docs: [], metadata: { fromCache: true } });

    it.each([
      ['hasta program iznini kapattıysa', denied],
      ['bakıcı çevrimdışıysa (SDK önbellekten boş liste döner)', offline],
    ])('%s yüzde bilinmez', async (_label, read) => {
      (getDocs as jest.Mock).mockImplementation(read);

      const schedule = await getPatientFullSchedule('p1');
      expect(schedule).toMatchObject({
        scheduleReadable: false,
        historyReadable: false,
        todayPercent: null,
        medicines: [],
        todayReminderTimes: [],
        logs: [],
      });
    });

    it('yalnız doz kayıtları kapalıysa program gelir, yüzde bilinmez', async () => {
      (getDocs as jest.Mock)
        .mockResolvedValueOnce(rows([{ id: 'med-1', name: 'Aspirin' }]))
        .mockResolvedValueOnce(rows([{ id: 'rt-am', medicineId: 'med-1', time: '08:00' }]))
        .mockImplementationOnce(denied);

      const schedule = await getPatientFullSchedule('p1');
      expect(schedule).toMatchObject({
        scheduleReadable: true,
        historyReadable: false,
        todayPercent: null,
        todayTotalCount: 1,
      });
    });

    it('yüzde ve liste yalnız hastanın bugün alacağı dozları sayar', async () => {
      (getDocs as jest.Mock)
        .mockResolvedValueOnce(
          rows([
            { id: 'med-1', name: 'Aspirin', isActive: true },
            { id: 'med-2', name: 'Bitmiş kür', isActive: false },
          ])
        )
        .mockResolvedValueOnce(
          rows([
            { id: 'rt-am', medicineId: 'med-1', time: '08:00', isEnabled: true },
            { id: 'rt-kapali', medicineId: 'med-1', time: '20:00', isEnabled: false },
            { id: 'rt-pasif', medicineId: 'med-2', time: '09:00', isEnabled: true },
          ])
        )
        .mockResolvedValueOnce(
          rows([
            {
              id: 'log-1',
              medicineId: 'med-1',
              reminderTimeId: 'rt-am',
              scheduledTime: `${getLocalDateKey(new Date())}T08:00:00`,
              status: 'taken',
            },
          ])
        );

      const schedule = await getPatientFullSchedule('p1');
      expect(schedule).toMatchObject({
        todayCompletedCount: 1,
        todayTotalCount: 1,
        todayPercent: 100,
      });
      expect(schedule.todayReminderTimes.map(rt => rt.id)).toEqual(['rt-am']);
    });

    it('okunabilen ama boş program eskisi gibi %100', async () => {
      (getDocs as jest.Mock).mockResolvedValue({ docs: [], metadata: { fromCache: false } });

      const schedule = await getPatientFullSchedule('p1');
      expect(schedule).toMatchObject({
        scheduleReadable: true,
        historyReadable: true,
        todayPercent: 100,
      });
    });
  });
});
