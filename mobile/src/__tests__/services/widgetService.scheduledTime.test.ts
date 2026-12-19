/**
 * Widget [Alindi] dugmesi (WidgetTakenReceiver.kt) dozu kuyruga yazarken
 * widget onbellegindeki PLANLANAN zamani da tasir (bkz. nativeAlarmActions.ts).
 * Bu yuzden widget'a giden her satir `scheduledTime` icermeli.
 */

const mockUpdateWidgetData = jest.fn().mockResolvedValue(undefined);
jest.mock('react-native', () => ({
  Platform: { OS: 'android' },
  NativeModules: {
    WidgetDataModule: {
      updateWidgetData: (...args: unknown[]) => mockUpdateWidgetData(...args),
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

import { updateWidgetData } from '../../services/widgetService';
import type { Medicine, ReminderTime } from '../../types';

describe('widgetService.updateWidgetData', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers().setSystemTime(new Date(2026, 10, 12, 10, 0, 0));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('her widget satirina bugunun planlanan zamanini (yerel, saat dilimsiz) ekler', async () => {
    const medicines = [
      { id: 'med-1', name: 'Aspirin', dosage: '100mg', color: '#4ECDC4', isActive: true },
    ] as unknown as Medicine[];
    const reminderTimes = [
      { id: 'rt-1', medicineId: 'med-1', time: '23:58', isEnabled: true },
    ] as unknown as ReminderTime[];

    await updateWidgetData(medicines, reminderTimes, []);

    expect(mockUpdateWidgetData).toHaveBeenCalledTimes(1);
    const [rows] = mockUpdateWidgetData.mock.calls[0] as [Array<Record<string, unknown>>];
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      id: 'med-1',
      reminderTimeId: 'rt-1',
      time: '23:58',
      scheduledTime: '2026-11-12T23:58:00',
      isTaken: false,
    });
  });
});
