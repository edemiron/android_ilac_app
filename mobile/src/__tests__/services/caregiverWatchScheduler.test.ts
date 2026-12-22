/**
 * Bakıcının telefonuna kurulan "İlaç saati geldi" bildirimi yalnız hastanın bugün
 * gerçekten alacağı dozlar için kurulmalı (Firestore verisinden bildirime uçtan uca).
 */

jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  doc: jest.fn(),
  getDoc: jest.fn().mockResolvedValue({
    exists: () => true,
    data: () => ({ timeZone: 'Europe/Istanbul' }),
  }),
  query: jest.fn(),
  where: jest.fn(),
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

jest.mock('../../utils/notifications', () => ({ scheduleMedicineNotification: jest.fn() }));

jest.mock('../../services/cloudFunctions', () => ({
  FUNCTIONS_REGION: 'europe-west1',
  getFunctionsInstance: jest.fn(),
  callFunction: jest.fn(),
}));

import notifee from '@notifee/react-native';
import { getDocs } from 'firebase/firestore';
import { syncCaregiverWatchSchedules } from '../../services/caregiverWatchScheduler';

const rows = (list: Array<Record<string, unknown>>) => ({
  docs: list.map(row => ({ id: row.id, data: () => row })),
});

describe('syncCaregiverWatchSchedules', () => {
  beforeEach(() => {
    // 23 Aralık 2026 Çarşamba, İstanbul 06:00
    jest.useFakeTimers({ now: new Date('2026-12-23T03:00:00.000Z'), doNotFake: ['nextTick'] });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('kapalı hatırlatma, pasif ilaç ve günü olmayan ilaç için bildirim kurmaz', async () => {
    const startDate = '2026-12-01T09:00:00.000Z';
    (getDocs as jest.Mock)
      .mockResolvedValueOnce(
        rows([
          { id: 'gunluk', name: 'Günlük', isActive: true, startDate },
          { id: 'pasif', name: 'Pasif', isActive: false, startDate },
          {
            id: 'haftalik',
            name: 'Haftalık',
            isActive: true,
            startDate,
            scheduleType: 'specific_days',
            specificDays: [1],
          },
        ])
      )
      .mockResolvedValueOnce(
        rows([
          { id: 'acik', medicineId: 'gunluk', time: '08:00', isEnabled: true },
          { id: 'kapali', medicineId: 'gunluk', time: '20:00', isEnabled: false },
          { id: 'rt-pasif', medicineId: 'pasif', time: '09:00', isEnabled: true },
          { id: 'rt-haftalik', medicineId: 'haftalik', time: '10:00', isEnabled: true },
        ])
      )
      .mockResolvedValueOnce(rows([]));

    await syncCaregiverWatchSchedules([{ id: 'p1', name: 'Ayşe' }] as never);

    const scheduled = (notifee.createTriggerNotification as jest.Mock).mock.calls.map(
      ([notification, trigger]) => [notification.data.reminderTimeId, trigger.timestamp]
    );
    expect(scheduled).toEqual([['acik', Date.parse('2026-12-23T05:00:00.000Z')]]);
  });
});
