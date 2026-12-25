/**
 * Alarm zinciri (continuity) testleri.
 *
 * Ana doz alarmi TEK ATIMLIK. Bu testler, bir alarm caldiktan sonra bir
 * SONRAKI calmanin kurulmasini garanti eden onarim mantigini sabitler.
 * Gerekce: src/utils/notifications/continuity.ts dosya basi.
 */

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

jest.mock('../../utils/logger', () => ({
  createScopedLogger: () => ({
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  }),
}));

const mockSchedule = jest.fn();
const mockScheduleBackups = jest.fn();
jest.mock('../../utils/notifications/schedule', () => ({
  scheduleMedicineNotification: (...args: unknown[]) => mockSchedule(...args),
  scheduleBackupAlarms: (...args: unknown[]) => mockScheduleBackups(...args),
}));

import notifee from '@notifee/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ensureUpcomingAlarms,
  ensureUpcomingAlarmsFromStorage,
  isTodaysDoseClosed,
  shouldForceNextDay,
} from '../../utils/notifications/continuity';
import { RINGING_WINDOW_MS } from '../../domain/alarmDose';
import { getAlarmNotificationId } from '../../utils/notifications/ids';
import { createDefaultUserSettings } from '../../utils/defaultSettings';
import { STORAGE_KEYS } from '../../constants';
import type { Medicine, MedicineLog, ReminderTime } from '../../types';

const mockedNotifee = notifee as unknown as {
  getTriggerNotificationIds: jest.Mock;
  getTriggerNotifications: jest.Mock;
  getDisplayedNotifications: jest.Mock;
};

/** Yerel saat dilimsiz bicim — store ve alarm ekrani bunu uretir. */
function localStamp(date: Date, time: string): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}T${time}:00`;
}

const NOW = new Date(2026, 10, 12, 14, 0, 0); // 12 Kasim 2026 14:00 yerel
const YESTERDAY = new Date(2026, 10, 11, 14, 0, 0);

const medicine: Medicine = {
  id: 'med-1',
  name: 'Parol',
  dosage: '500mg',
  frequency: 2,
  color: '#0D9488',
  isActive: true,
  startDate: '2026-01-01T00:00:00.000Z',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const morning: ReminderTime = {
  id: 'rt-morning',
  medicineId: 'med-1',
  time: '08:00',
  isEnabled: true,
};
const evening: ReminderTime = {
  id: 'rt-evening',
  medicineId: 'med-1',
  time: '20:00',
  isEnabled: true,
};

function logFor(reminderTimeId: string, scheduledTime: string, status: MedicineLog['status']) {
  return {
    id: `log-${reminderTimeId}-${status}`,
    medicineId: 'med-1',
    reminderTimeId,
    scheduledTime,
    status,
  } as MedicineLog;
}

beforeEach(() => {
  jest.clearAllMocks();
  mockSchedule.mockResolvedValue('scheduled-id');
  mockedNotifee.getTriggerNotificationIds = jest.fn().mockResolvedValue([]);
  mockedNotifee.getDisplayedNotifications = jest.fn().mockResolvedValue([]);
  mockedNotifee.getTriggerNotifications = jest.fn().mockResolvedValue([]);
  mockScheduleBackups.mockResolvedValue(3);
});

describe('shouldForceNextDay', () => {
  it('bugunun dozu cozumlendiyse true (saat gecmemis olsa bile)', () => {
    expect(shouldForceNextDay(localStamp(NOW, '20:00'), NOW)).toBe(true);
  });

  it('gecmis bir gunun dozu sonradan isaretlendiyse false', () => {
    expect(shouldForceNextDay(localStamp(YESTERDAY, '20:00'), NOW)).toBe(false);
  });

  it('epoch-ms string bicimini anlar', () => {
    expect(shouldForceNextDay(String(NOW.getTime()), NOW)).toBe(true);
  });

  it('ayristirilamayan deger icin false', () => {
    expect(shouldForceNextDay('bozuk', NOW)).toBe(false);
    expect(shouldForceNextDay(undefined, NOW)).toBe(false);
  });
});

describe('isTodaysDoseClosed', () => {
  it.each(['taken', 'skipped', 'missed'] as const)('%s durumu dozu kapatir', status => {
    const logs = [logFor('rt-evening', localStamp(NOW, '20:00'), status)];
    expect(isTodaysDoseClosed(logs, 'rt-evening', NOW)).toBe(true);
  });

  it('baska hatirlatmanin logu bu dozu kapatmaz', () => {
    const logs = [logFor('rt-morning', localStamp(NOW, '08:00'), 'taken')];
    expect(isTodaysDoseClosed(logs, 'rt-evening', NOW)).toBe(false);
  });

  it('dunun logu bugunun dozunu kapatmaz', () => {
    const logs = [logFor('rt-evening', localStamp(YESTERDAY, '20:00'), 'taken')];
    expect(isTodaysDoseClosed(logs, 'rt-evening', NOW)).toBe(false);
  });
});

describe('ensureUpcomingAlarms', () => {
  const settings = createDefaultUserSettings({ quietHoursEnabled: true });
  const state = { medicines: [medicine], reminderTimes: [morning, evening], settings };

  it('bekleyen tetikleyicisi olmayan her hatirlatmayi kurar', async () => {
    const armed = await ensureUpcomingAlarms(state, 'test', NOW);

    expect(armed).toBe(2);
    expect(mockSchedule).toHaveBeenCalledTimes(2);
  });

  it('zaten kurulu olan alarma DOKUNMAZ', async () => {
    mockedNotifee.getTriggerNotificationIds.mockResolvedValue([
      getAlarmNotificationId('med-1', 'rt-morning'),
    ]);

    const armed = await ensureUpcomingAlarms(state, 'test', NOW);

    expect(armed).toBe(1);
    expect(mockSchedule).toHaveBeenCalledTimes(1);
    expect(mockSchedule.mock.calls[0][1]).toBe(evening);
  });

  it('kullanicinin AYARLARINI gecirir (varsayilan `true` degil)', async () => {
    await ensureUpcomingAlarms(state, 'test', NOW);

    expect(mockSchedule.mock.calls[0][2]).toBe(settings);
  });

  it('su an CALAN alarmi dusurmez', async () => {
    mockedNotifee.getDisplayedNotifications.mockResolvedValue([
      {
        id: getAlarmNotificationId('med-1', 'rt-morning'),
        notification: {
          id: getAlarmNotificationId('med-1', 'rt-morning'),
          data: { scheduledTime: new Date(NOW.getTime() - 2 * 60 * 1000).toISOString() },
        },
      },
    ]);

    await ensureUpcomingAlarms(state, 'test', NOW);

    expect(mockSchedule).toHaveBeenCalledTimes(1);
    expect(mockSchedule.mock.calls[0][1]).toBe(evening);
  });

  it('yanitlanmamis ESKI bildirim sonraki alarmi engellemez', async () => {
    mockedNotifee.getDisplayedNotifications.mockResolvedValue([
      {
        id: getAlarmNotificationId('med-1', 'rt-morning'),
        notification: {
          id: getAlarmNotificationId('med-1', 'rt-morning'),
          data: {
            scheduledTime: new Date(NOW.getTime() - RINGING_WINDOW_MS - 60_000).toISOString(),
          },
        },
      },
    ]);

    const armed = await ensureUpcomingAlarms(state, 'test', NOW);

    expect(armed).toBe(2);
  });

  it('bugunku doz kapandiysa sonraki calmayi YARINA zorlar', async () => {
    await ensureUpcomingAlarms(
      {
        ...state,
        medicineLogs: [logFor('rt-evening', localStamp(NOW, '20:00'), 'taken')],
      },
      'test',
      NOW
    );

    const byReminder = new Map(mockSchedule.mock.calls.map(call => [call[1].id, call[4]]));
    expect(byReminder.get('rt-evening')).toBe(true);
    expect(byReminder.get('rt-morning')).toBe(false);
  });

  it('pasif ilac ve kapali hatirlatma icin alarm kurmaz', async () => {
    const armed = await ensureUpcomingAlarms(
      {
        medicines: [{ ...medicine, isActive: false }],
        reminderTimes: [morning, { ...evening, isEnabled: false }],
        settings,
      },
      'test',
      NOW
    );

    expect(armed).toBe(0);
    expect(mockSchedule).not.toHaveBeenCalled();
  });

  it('bekleyen tetikleyiciler okunamazsa KOR kurulum yapmaz', async () => {
    mockedNotifee.getTriggerNotificationIds.mockRejectedValue(new Error('native yok'));

    const armed = await ensureUpcomingAlarms(state, 'test', NOW);

    expect(armed).toBe(0);
    expect(mockSchedule).not.toHaveBeenCalled();
  });

  it('kurulamayan alarmi sayaca eklemez', async () => {
    mockSchedule.mockResolvedValueOnce(null).mockResolvedValueOnce('ok');

    expect(await ensureUpcomingAlarms(state, 'test', NOW)).toBe(1);
  });
});

describe('ensureUpcomingAlarmsFromStorage', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('persist kaydindan okur ve eksik alarmlari kurar', async () => {
    await AsyncStorage.setItem(
      STORAGE_KEYS.MEDICINE_STORAGE,
      JSON.stringify({
        state: {
          medicines: [medicine],
          reminderTimes: [morning],
          medicineLogs: [],
          settings: createDefaultUserSettings(),
        },
      })
    );

    expect(await ensureUpcomingAlarmsFromStorage('bg')).toBe(1);
    expect(mockSchedule).toHaveBeenCalledTimes(1);
  });

  it('kayit yoksa ya da bozuksa sessizce 0 doner', async () => {
    expect(await ensureUpcomingAlarmsFromStorage('bg')).toBe(0);

    await AsyncStorage.setItem(STORAGE_KEYS.MEDICINE_STORAGE, '{bozuk json');
    expect(await ensureUpcomingAlarmsFromStorage('bg')).toBe(0);
    expect(mockSchedule).not.toHaveBeenCalled();
  });
});

describe('ensureUpcomingAlarms — yedek alarmlar', () => {
  const state = { medicines: [medicine], reminderTimes: [evening], medicineLogs: [] };
  const mainId = getAlarmNotificationId('med-1', 'rt-evening');
  const tonight = new Date(2026, 10, 12, 20, 0, 0);

  it('calan bir YEDEK alarm varken ana alarmi yeniden kurmaz (yedegi dusurmesin)', async () => {
    mockedNotifee.getDisplayedNotifications.mockResolvedValue([
      {
        notification: {
          id: 'backup-med-1-rt-evening-20261112',
          data: {
            medicineId: 'med-1',
            reminderTimeId: 'rt-evening',
            scheduledTime: new Date(NOW.getTime() - 5 * 60 * 1000).toISOString(),
          },
        },
      },
    ]);

    const armed = await ensureUpcomingAlarms(state, 'test', NOW);

    expect(armed).toBe(0);
    expect(mockSchedule).not.toHaveBeenCalled();
  });

  it('eski (penceresi gecmis) yedek bildirimi engel saymaz', async () => {
    mockedNotifee.getDisplayedNotifications.mockResolvedValue([
      {
        notification: {
          id: 'backup-med-1-rt-evening-20261111',
          data: {
            medicineId: 'med-1',
            reminderTimeId: 'rt-evening',
            scheduledTime: new Date(NOW.getTime() - RINGING_WINDOW_MS - 1000).toISOString(),
          },
        },
      },
    ]);

    await ensureUpcomingAlarms(state, 'test', NOW);

    expect(mockSchedule).toHaveBeenCalledTimes(1);
  });

  it('ana alarm bekliyor ama yedegi yoksa, yedekleri GERCEK tetik zamanindan sonrasina kurar', async () => {
    mockedNotifee.getTriggerNotificationIds.mockResolvedValue([mainId]);
    mockedNotifee.getTriggerNotifications.mockResolvedValue([
      { notification: { id: mainId }, trigger: { timestamp: tonight.getTime() } },
    ]);

    await ensureUpcomingAlarms(state, 'test', NOW);

    expect(mockSchedule).not.toHaveBeenCalled();
    expect(mockScheduleBackups).toHaveBeenCalledTimes(1);
    const [med, rt, , after] = mockScheduleBackups.mock.calls[0];
    expect(med.id).toBe('med-1');
    expect(rt.id).toBe('rt-evening');
    expect((after as Date).getTime()).toBe(tonight.getTime());
  });

  it('ana alarmin zamani okunamazsa yedek KURMAZ (tahminle cift alarm riski)', async () => {
    mockedNotifee.getTriggerNotificationIds.mockResolvedValue([mainId]);
    mockedNotifee.getTriggerNotifications.mockResolvedValue([]);

    await ensureUpcomingAlarms(state, 'test', NOW);

    expect(mockScheduleBackups).not.toHaveBeenCalled();
  });

  it('yedegi olan hatirlatmaya dokunmaz', async () => {
    mockedNotifee.getTriggerNotificationIds.mockResolvedValue([
      mainId,
      'backup-med-1-rt-evening-20261113',
    ]);

    await ensureUpcomingAlarms(state, 'test', NOW);

    expect(mockSchedule).not.toHaveBeenCalled();
    expect(mockScheduleBackups).not.toHaveBeenCalled();
    expect(mockedNotifee.getTriggerNotifications).not.toHaveBeenCalled();
  });
});
