/** Erteleme tek yoldan geçer: Bugün, alarm ekranı ve bildirimdeki "Ertele". */
const mockSchedule = jest.fn();
const mockCancel = jest.fn((..._args: unknown[]) => Promise.resolve());
jest.mock('../../utils/notifications', () => ({
  scheduleSnoozeNotification: (...args: unknown[]) => mockSchedule(...args),
  cancelNotification: (...args: unknown[]) => mockCancel(...args),
}));

import { snoozeDose, snoozeDoses } from '../../stores/helpers/snoozeDose';
import { DEFAULT_USER_SETTINGS } from '../../utils/defaultSettings';
import { createMedicine, createReminderTime } from '../helpers/factories';

const dose = (id: string) => ({
  medicine: createMedicine({ id: `ilac-${id}` }),
  reminderTime: createReminderTime({ id: `saat-${id}`, medicineId: `ilac-${id}` }),
  originalScheduledTime: '2026-12-29T08:00:00',
  snoozeCount: 1,
});
const triggerTime = new Date(2026, 11, 29, 8, 15);
const armed = (notificationId: string) => ({ notificationId, triggerTime });

describe('snoozeDose', () => {
  const createSnooze = jest.fn();
  const settings = {
    ...DEFAULT_USER_SETTINGS,
    snoozeDuration: 10,
    hideMedicineNameInReminders: true,
  };
  const store = { settings, createSnooze };

  beforeEach(() => {
    jest.clearAllMocks();
    mockSchedule.mockReset();
  });

  it('kullanıcının ayarını ve süresini geçirir; kayıt bildirimle aynı kimliği taşır', async () => {
    mockSchedule.mockResolvedValue(armed('n1'));
    expect(await snoozeDose(store, dose('a'))).toBe(true);
    const request = mockSchedule.mock.calls[0][0];
    expect(request).toMatchObject({ settings, snoozeDuration: 10, snoozeCount: 1 });
    expect(createSnooze).toHaveBeenCalledWith(
      'ilac-a',
      'saat-a',
      '2026-12-29T08:00:00',
      triggerTime,
      'n1',
      request.snoozeId
    );
  });

  it('seçilen dakika ayardaki sürenin yerine geçer; her dozun kimliği ayrıdır', async () => {
    mockSchedule.mockResolvedValueOnce(armed('n1')).mockResolvedValueOnce(armed('n2'));
    expect(await snoozeDoses(store, [dose('a'), dose('b')], 30)).toBe(true);
    const [first, second] = mockSchedule.mock.calls.map(([request]) => request);
    expect([first.snoozeDuration, second.snoozeDuration]).toEqual([30, 30]);
    expect(first.snoozeId).not.toBe(second.snoozeId);
    expect(createSnooze).toHaveBeenCalledTimes(2);
  });

  it('biri kurulamazsa kurulan iptal edilir, hiçbir kayıt yazılmaz: hak düşmez', async () => {
    mockSchedule.mockResolvedValueOnce(armed('n1')).mockResolvedValueOnce(null);
    expect(await snoozeDoses(store, [dose('a'), dose('b')], 15)).toBe(false);
    expect(mockCancel).toHaveBeenCalledTimes(1);
    expect(mockCancel).toHaveBeenCalledWith('n1', {
      medicineId: 'ilac-a',
      reminderTimeId: 'saat-a',
    });
    expect(createSnooze).not.toHaveBeenCalled();
  });
});
