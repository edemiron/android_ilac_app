/**
 * `getTodayReminders` — gece yarısından sonra UTC-Z yazılmış doz log'u.
 *
 * Eski kod log'u `scheduledTime.startsWith(<bugün>)` ve HAM dize slot anahtarıyla
 * eşliyordu. TR'de yerel 00:30 dozu `2026-12-19T21:30:00.000Z` olarak yazılınca hem
 * önek dünü gösteriyor hem de `rt__2026-12-20T00:30:00` anahtarı tutmuyordu: alınmış
 * doz Ana ekranda "bekliyor" kalıyordu. Z metni YEREL `Date`ten üretildiği için test
 * her saat diliminde geçer, UTC'nin ilerisindeki makinede hatayı gerçekten yakalar.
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

import { useMedicineStore } from '../../stores/medicineStore';
import type { Medicine, MedicineLog, ReminderTime } from '../../types';

const medicine: Medicine = {
  id: 'med-1',
  name: 'Gece İlacı',
  dosage: '1',
  isActive: true,
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  color: '#FF6B6B',
  frequency: 2,
  startDate: '2024-01-01',
};

const night: ReminderTime = { id: 'rt-night', medicineId: 'med-1', time: '00:30', isEnabled: true };
const morning: ReminderTime = { id: 'rt-am', medicineId: 'med-1', time: '08:00', isEnabled: true };

function localZ(hh: number, mm: number, day = 20): string {
  return new Date(2026, 11, day, hh, mm, 0, 0).toISOString();
}

describe('getTodayReminders — yerel gün + biçimden bağımsız slot', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date(2026, 11, 20, 2, 0, 0, 0) });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  function remindersWith(logs: MedicineLog[]) {
    useMedicineStore.setState({
      medicines: [medicine],
      reminderTimes: [night, morning],
      medicineLogs: logs,
    });
    return useMedicineStore.getState().getTodayReminders();
  }

  it("00:30 dozunun UTC-Z log'u bugünün slotunda bulunur", () => {
    const taken: MedicineLog = {
      id: 'log-1',
      medicineId: 'med-1',
      reminderTimeId: 'rt-night',
      scheduledTime: localZ(0, 30),
      status: 'taken',
    };
    const result = remindersWith([taken]);
    const nightRow = result.find(r => r.reminderTime.id === 'rt-night');
    expect(nightRow?.log?.status).toBe('taken');
    // Aynı ilacın diğer dozu bu log'la kapanmaz.
    expect(result.find(r => r.reminderTime.id === 'rt-am')?.log).toBeUndefined();
  });

  it("DÜNKÜ 00:30 log'u bugünü kapatmaz", () => {
    const yesterday: MedicineLog = {
      id: 'log-0',
      medicineId: 'med-1',
      reminderTimeId: 'rt-night',
      scheduledTime: localZ(0, 30, 19),
      status: 'taken',
    };
    const result = remindersWith([yesterday]);
    expect(result.find(r => r.reminderTime.id === 'rt-night')?.log).toBeUndefined();
  });

  it('aynı doz için UTC-Z missed + yerel taken → taken gösterilir (çift kayıt yok)', () => {
    const result = remindersWith([
      {
        id: 'auto',
        medicineId: 'med-1',
        reminderTimeId: 'rt-night',
        scheduledTime: localZ(0, 30),
        status: 'missed',
      },
      {
        id: 'manual',
        medicineId: 'med-1',
        reminderTimeId: 'rt-night',
        scheduledTime: '2026-12-20T00:30:00',
        status: 'taken',
      },
    ]);
    const nightRows = result.filter(r => r.reminderTime.id === 'rt-night');
    expect(nightRows).toHaveLength(1);
    expect(nightRows[0].log?.id).toBe('manual');
  });
});
