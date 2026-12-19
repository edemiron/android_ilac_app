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
  createScopedLogger: () => ({
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  }),
}));

const mockEnsure = jest.fn().mockResolvedValue(0);
jest.mock('../../utils/notifications/continuity', () => ({
  ensureUpcomingAlarms: (...args: unknown[]) => mockEnsure(...args),
}));

const mockLogTaken = jest.fn();
const mockState = {
  reminderTimes: [
    { id: 'rt-1', medicineId: 'med-1', time: '22:42', isEnabled: true },
    { id: 'rt-geceyarisi', medicineId: 'med-1', time: '23:58', isEnabled: true },
  ],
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
        {
          action: 'take',
          medicineId: 'med-1',
          reminderTimeId: 'rt-1',
          timestamp: pressedAt.getTime(),
        },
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
        {
          action: 'take',
          medicineId: 'med-9',
          reminderTimeId: 'rt-yok',
          timestamp: pressedAt.getTime(),
        },
      ])
    );

    expect(await applyPendingNativeAlarmActions('test')).toBe(0);
    expect(mockLogTaken).not.toHaveBeenCalled();
    expect(mockClearPending).toHaveBeenCalledTimes(1);
  });

  it('"snooze" aksiyonu doz kaydi yazmaz', async () => {
    mockGetPending.mockResolvedValue(
      queue([
        {
          action: 'snooze',
          medicineId: 'med-1',
          reminderTimeId: 'rt-1',
          timestamp: pressedAt.getTime(),
        },
      ])
    );

    expect(await applyPendingNativeAlarmActions('test')).toBe(0);
    expect(mockLogTaken).not.toHaveBeenCalled();
  });
});

/**
 * Widget "Alindi" dugmesi (WidgetTakenReceiver.kt) AYNI kuyruga yazar. Widget
 * bildirimden farkli olarak gun icinde HERHANGI bir saatte basilabilir; bu
 * yuzden kuyruk ogesi widget onbellegindeki planlanan zamani (`scheduledTime`)
 * da tasir.
 */
describe('widget kaynakli "take" aksiyonu', () => {
  const widgetItem = (extra: Record<string, unknown> = {}) => ({
    action: 'take',
    source: 'widget',
    medicineId: 'med-1',
    reminderTimeId: 'rt-geceyarisi',
    timestamp: new Date(2026, 10, 12, 10, 0, 0).getTime(),
    ...extra,
  });

  it('dozdan SAATLER ONCE basilan widget dugmesi ayni gunun dozuna yazilir (dune DEGIL)', async () => {
    // 10:00'da 23:58 dozu icin basildi: saatten-sonra-basma kurali (12 sa) bunu
    // "dune ait" sanip 11 Kasim'a yazardi.
    mockGetPending.mockResolvedValue(queue([widgetItem({ scheduledTime: '2026-11-12T23:58:00' })]));

    expect(await applyPendingNativeAlarmActions('widget')).toBe(1);
    expect(mockLogTaken).toHaveBeenCalledWith('rt-geceyarisi', '2026-11-12T23:58:00', 'med-1');
    expect(mockClearPending).toHaveBeenCalledTimes(1);
  });

  it('gece yarisindan sonra eski gunun widget satirina basilirsa o gunun dozuna yazilir', async () => {
    mockGetPending.mockResolvedValue(
      queue([
        widgetItem({
          scheduledTime: '2026-11-12T23:58:00',
          timestamp: new Date(2026, 10, 13, 0, 3, 0).getTime(),
        }),
      ])
    );

    await applyPendingNativeAlarmActions('widget');
    expect(mockLogTaken).toHaveBeenCalledWith('rt-geceyarisi', '2026-11-12T23:58:00', 'med-1');
  });

  it.each([
    ['bozuk bicim', 'dun-gece'],
    ['gunlerce bayat onbellek', '2026-11-05T23:58:00'],
    ['gelecek gun', '2026-11-14T23:58:00'],
  ])('planlanan zaman guvenilmezse (%s) bildirimdeki cozumlemeye duser', async (_ad, bad) => {
    mockGetPending.mockResolvedValue(queue([widgetItem({ scheduledTime: bad })]));

    await applyPendingNativeAlarmActions('widget');
    // Eski davranis: dugme basma anina gore cozumleme (10:00 -> 23:58 dune kayar).
    expect(mockLogTaken).toHaveBeenCalledWith('rt-geceyarisi', '2026-11-11T23:58:00', 'med-1');
  });

  it('planlanan zamani olmayan eski kuyruk ogesi (bildirim dugmesi) aynen calisir', async () => {
    mockGetPending.mockResolvedValue(
      queue([
        {
          action: 'take',
          medicineId: 'med-1',
          reminderTimeId: 'rt-1',
          timestamp: pressedAt.getTime(),
        },
      ])
    );

    await applyPendingNativeAlarmActions('notification');
    expect(mockLogTaken).toHaveBeenCalledWith('rt-1', '2026-11-12T22:42:00', 'med-1');
  });

  it('ayni widget dozuna cift dokunus kuyrukta iki kez olsa da tek kez kaydedilir', async () => {
    const item = widgetItem({ scheduledTime: '2026-11-12T23:58:00' });
    mockGetPending.mockResolvedValue(queue([item, { ...item, timestamp: item.timestamp + 900 }]));

    expect(await applyPendingNativeAlarmActions('widget')).toBe(1);
    expect(mockLogTaken).toHaveBeenCalledTimes(1);
  });

  it('bildirim ve widget aksiyonu ayni kuyrukta birlikte islenir', async () => {
    mockGetPending.mockResolvedValue(
      queue([
        widgetItem({ scheduledTime: '2026-11-12T23:58:00' }),
        {
          action: 'take',
          medicineId: 'med-1',
          reminderTimeId: 'rt-1',
          timestamp: pressedAt.getTime(),
        },
      ])
    );

    expect(await applyPendingNativeAlarmActions('karisik')).toBe(2);
    expect(mockLogTaken).toHaveBeenCalledWith('rt-geceyarisi', '2026-11-12T23:58:00', 'med-1');
    expect(mockLogTaken).toHaveBeenCalledWith('rt-1', '2026-11-12T22:42:00', 'med-1');
  });
});
