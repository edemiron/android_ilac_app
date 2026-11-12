/**
 * Native bildirim dugmesi ([İlacı Aldım]) dozu KAYDEDER.
 * Gerekce: src/utils/notifications/nativeAlarmActions.ts dosya basi.
 */

const mockGetPending = jest.fn();
const mockClearPending = jest.fn().mockResolvedValue(true);
jest.mock('react-native', () => ({
  NativeModules: {
    AlarmModule: {
      getPendingAlarmActions: (...args: unknown[]) => mockGetPending(...args),
      clearPendingAlarmActions: (...args: unknown[]) => mockClearPending(...args),
    },
  },
}));

jest.mock('../../utils/logger', () => ({
  createScopedLogger: () => ({ debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn() }),
}));

const mockEnsure = jest.fn().mockResolvedValue(0);
jest.mock('../../utils/notifications/continuity', () => ({
  ensureUpcomingAlarms: (...args: unknown[]) => mockEnsure(...args),
}));

const mockLogTaken = jest.fn();
const mockState = {
  reminderTimes: [{ id: 'rt-1', medicineId: 'med-1', time: '22:42', isEnabled: true }],
  logMedicineTaken: (...args: unknown[]) => mockLogTaken(...args),
};
jest.mock('../../stores/medicineStore', () => ({
  useMedicineStore: { getState: () => mockState, persist: { hasHydrated: () => true } },
  whenNotificationWorkSettled: () => Promise.resolve(),
}));

import {
  applyPendingNativeAlarmActions,
  parseNativeAlarmActions,
  resolveActionScheduledTime,
} from '../../utils/notifications/nativeAlarmActions';

const pressedAt = new Date(2026, 10, 12, 22, 42, 8);
const queue = (items: unknown[]) => JSON.stringify(items);

beforeEach(() => {
  jest.clearAllMocks();
});

describe('resolveActionScheduledTime', () => {
  it('dugmeye basilan gunun planlanan saatini yerel bicimde verir', () => {
    expect(resolveActionScheduledTime({ time: '22:42' }, pressedAt)).toBe('2026-11-12T22:42:00');
  });

  it('gece yarisindan sonra basilan dugme ONCEKI gecenin dozuna yazilir', () => {
    const afterMidnight = new Date(2026, 10, 13, 0, 3, 0);
    expect(resolveActionScheduledTime({ time: '23:58' }, afterMidnight)).toBe(
      '2026-11-12T23:58:00'
    );
  });

  it('saatinden biraz ONCE basilan dugme ayni gunun dozudur', () => {
    const early = new Date(2026, 10, 12, 20, 0, 0);
    expect(resolveActionScheduledTime({ time: '22:42' }, early)).toBe('2026-11-12T22:42:00');
  });
});

describe('parseNativeAlarmActions', () => {
  it('bozuk veriyi ve eksik alanli kayitlari atar', () => {
    expect(parseNativeAlarmActions(null)).toEqual([]);
    expect(parseNativeAlarmActions('bozuk')).toEqual([]);
    expect(parseNativeAlarmActions(queue([{ action: 'take' }]))).toEqual([]);
  });
});

describe('applyPendingNativeAlarmActions', () => {
  it('kuyruktaki "take" aksiyonunu doz olarak kaydeder, SONRA kuyrugu temizler', async () => {
    mockGetPending.mockResolvedValue(
      queue([
        { action: 'take', medicineId: 'med-1', reminderTimeId: 'rt-1', timestamp: pressedAt.getTime() },
      ])
    );
    const order: string[] = [];
    mockLogTaken.mockImplementation(() => order.push('log'));
    mockClearPending.mockImplementation(async () => {
      order.push('clear');
      return true;
    });

    const applied = await applyPendingNativeAlarmActions('test');

    expect(applied).toBe(1);
    expect(mockLogTaken).toHaveBeenCalledWith('rt-1', '2026-11-12T22:42:00', 'med-1');
    expect(order).toEqual(['log', 'clear']);
    // Doz cozumlendi: sonraki calmanin kurulu oldugu dogrulanir.
    expect(mockEnsure).toHaveBeenCalledTimes(1);
  });

  it('kuyruk bossa hicbir sey yapmaz', async () => {
    mockGetPending.mockResolvedValue('[]');

    expect(await applyPendingNativeAlarmActions('test')).toBe(0);
    expect(mockLogTaken).not.toHaveBeenCalled();
    expect(mockClearPending).not.toHaveBeenCalled();
  });

  it('hatirlatmasi silinmis aksiyonu kaydetmez ama kuyrukta da birakmaz', async () => {
    mockGetPending.mockResolvedValue(
      queue([
        { action: 'take', medicineId: 'med-9', reminderTimeId: 'rt-yok', timestamp: pressedAt.getTime() },
      ])
    );

    expect(await applyPendingNativeAlarmActions('test')).toBe(0);
    expect(mockLogTaken).not.toHaveBeenCalled();
    expect(mockClearPending).toHaveBeenCalledTimes(1);
  });

  it('"snooze" aksiyonu doz kaydi yazmaz', async () => {
    mockGetPending.mockResolvedValue(
      queue([
        { action: 'snooze', medicineId: 'med-1', reminderTimeId: 'rt-1', timestamp: pressedAt.getTime() },
      ])
    );

    expect(await applyPendingNativeAlarmActions('test')).toBe(0);
    expect(mockLogTaken).not.toHaveBeenCalled();
  });
});
