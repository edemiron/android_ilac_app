/**
 * missedReminders tests — Sprint 8 devamı
 */

import { markMissedReminders } from '../../utils/missedReminders';
import type { Medicine, ReminderTime, MedicineLog, Snooze } from '../../types';

const baseMedicine: Medicine = {
  id: 'med-1',
  name: 'Test Med',
  dosage: '500mg',
  isActive: true,
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  color: '#FF6B6B',
  frequency: 1,
  // Denetlenen gün başlıyor: önceki günün dozları bu testlerin konusu değil
  startDate: '2024-06-25T00:00:00',
};

const baseReminder: ReminderTime = {
  id: 'rt-1',
  medicineId: 'med-1',
  time: '08:00',
  isEnabled: true,
};

describe('markMissedReminders', () => {
  it('returns empty array when no medicines exist', () => {
    const result = markMissedReminders([], [], []);
    expect(result).toEqual([]);
  });

  it('skips inactive medicines', () => {
    const inactiveMed = { ...baseMedicine, isActive: false };
    const result = markMissedReminders(
      [inactiveMed],
      [baseReminder],
      [],
      new Date('2024-06-25T20:00:00Z')
    );
    expect(result).toEqual([]);
  });

  it('skips disabled reminder times', () => {
    const disabledRt = { ...baseReminder, isEnabled: false };
    const result = markMissedReminders(
      [baseMedicine],
      [disabledRt],
      [],
      new Date('2024-06-25T20:00:00Z')
    );
    expect(result).toEqual([]);
  });

  it('returns empty for future reminder times', () => {
    const futureRt = { ...baseReminder, time: '23:59' };
    const result = markMissedReminders(
      [baseMedicine],
      [futureRt],
      [],
      new Date('2024-06-25T08:00:00Z')
    );
    expect(result).toEqual([]);
  });

  it('returns empty when log already exists for today', () => {
    const existingLog: MedicineLog = {
      id: 'log-1',
      medicineId: 'med-1',
      reminderTimeId: 'rt-1',
      scheduledTime: '2024-06-25T08:00:00Z',
      status: 'taken',
      takenAt: '2024-06-25T08:01:00Z',
    };
    const result = markMissedReminders(
      [baseMedicine],
      [baseReminder],
      [existingLog],
      new Date('2024-06-25T20:00:00Z')
    );
    expect(result).toEqual([]);
  });

  it('creates missed log when reminder is past and no log exists', () => {
    const result = markMissedReminders(
      [baseMedicine],
      [baseReminder],
      [],
      new Date('2024-06-25T20:00:00Z'),
      0 // gracePeriodMinutes = 0, immediate
    );
    expect(result.length).toBeGreaterThan(0);
    expect(result[0].medicineId).toBe('med-1');
    expect(result[0].reminderTimeId).toBe('rt-1');
    expect(result[0].status).toBe('missed');
  });

  it('does not throw with multiple medicines and reminders', () => {
    const medicines: Medicine[] = [
      { ...baseMedicine, id: 'med-1' },
      { ...baseMedicine, id: 'med-2', name: 'Med 2' },
    ];
    const reminders: ReminderTime[] = [
      { ...baseReminder, medicineId: 'med-1', time: '07:00' },
      { ...baseReminder, id: 'rt-2', medicineId: 'med-2', time: '07:30' },
    ];
    expect(() =>
      markMissedReminders(medicines, reminders, [], new Date('2024-06-25T20:00:00Z'), 0)
    ).not.toThrow();
  });

  it('skips medicines when not scheduled for target day (specificDays)', () => {
    // 2024-06-25 Salı günüdür (day index 2)
    // specificDays = [1] (yalnızca Pazartesi)
    const mondayOnlyMed: Medicine = {
      ...baseMedicine,
      scheduleType: 'specific_days',
      specificDays: [1],
    };
    const result = markMissedReminders(
      [mondayOnlyMed],
      [baseReminder],
      [],
      new Date('2024-06-25T20:00:00Z'),
      0
    );
    expect(result).toEqual([]);
  });

  it('skips medicines when past endDate (treatment completed)', () => {
    const expiredMed: Medicine = {
      ...baseMedicine,
      endDate: '2024-06-20',
    };
    const result = markMissedReminders(
      [expiredMed],
      [baseReminder],
      [],
      new Date('2024-06-25T20:00:00Z'),
      0
    );
    expect(result).toEqual([]);
  });
});

describe('markMissedReminders — ertelenen doz', () => {
  const at = (hours: number, minutes: number) => new Date(2026, 11, 25, hours, minutes);
  /** 08:00 dozunun `trigger` anında çalacak (ya da çalmış) ertelemesi. */
  const snoozeAt = (trigger: Date, overrides: Partial<Snooze> = {}): Snooze => ({
    id: 'snooze-1',
    medicineId: 'med-1',
    reminderTimeId: 'rt-1',
    originalScheduledTime: '2026-12-25T08:00:00',
    triggerTime: trigger.toISOString(),
    notificationId: 'snooze-med-1-rt-1-snooze-1',
    snoozeCount: 1,
    isActive: true,
    createdAt: at(8, 0).toISOString(),
    ...overrides,
  });
  const missedAt = (now: Date, snoozes: Snooze[]) =>
    markMissedReminders(
      [{ ...baseMedicine, startDate: '2026-12-25T00:00:00' }],
      [baseReminder],
      [],
      now,
      60,
      snoozes
    );

  it('erteleme daha çalmadıysa doz kaçırıldı sayılmaz', () => {
    expect(missedAt(at(9, 2), [snoozeAt(at(9, 5))])).toEqual([]);
  });

  it('süre ertelemenin çalma anından sayılır, kayıt dozun kendi saatine yazılır', () => {
    const snoozes = [snoozeAt(at(9, 5))];
    expect(missedAt(at(10, 4), snoozes)).toEqual([]);
    expect(missedAt(at(10, 5), snoozes)).toEqual([
      expect.objectContaining({
        reminderTimeId: 'rt-1',
        scheduledTime: '2026-12-25T08:00:00',
        status: 'missed',
      }),
    ]);
  });

  it('birden çok ertelemede en son çalan geçerlidir', () => {
    const snoozes = [
      snoozeAt(at(8, 40), { id: 'snooze-2' }),
      snoozeAt(at(8, 20), { id: 'snooze-1' }),
    ];
    expect(missedAt(at(9, 30), snoozes)).toEqual([]);
    expect(missedAt(at(9, 40), snoozes)).toHaveLength(1);
  });

  it('doz saatinden önce çalan erteleme süreyi kısaltmaz', () => {
    const snoozes = [snoozeAt(at(7, 45))];
    expect(missedAt(at(8, 50), snoozes)).toEqual([]);
    expect(missedAt(at(9, 0), snoozes)).toHaveLength(1);
  });

  it.each([
    ['etkin olmayan', { isActive: false }],
    ['başka bir hatırlatmaya ait', { reminderTimeId: 'rt-2' }],
    ['saati okunamayan', { triggerTime: 'bozuk' }],
  ])('%s erteleme süreyi uzatmaz', (_name, overrides) => {
    expect(missedAt(at(9, 2), [snoozeAt(at(9, 5), overrides)])).toHaveLength(1);
  });
});

describe('markMissedReminders — süresi gece yarısından sonra dolan doz', () => {
  /** 25 Aralık'ın dozu; `gun` 26 ise ertesi gün. */
  const at = (day: number, hours: number, minutes: number) =>
    new Date(2026, 11, day, hours, minutes);
  const nightReminder: ReminderTime = { ...baseReminder, time: '23:30' };
  const nightMedicine: Medicine = { ...baseMedicine, startDate: '2026-12-25T00:00:00' };
  const nightLog = (overrides: Partial<MedicineLog> = {}): MedicineLog => ({
    id: 'log-1',
    medicineId: 'med-1',
    reminderTimeId: 'rt-1',
    scheduledTime: '2026-12-25T23:30:00',
    status: 'taken',
    ...overrides,
  });
  const nightSnooze = (doseTime: string, trigger: Date): Snooze => ({
    id: 'snooze-1',
    medicineId: 'med-1',
    reminderTimeId: 'rt-1',
    originalScheduledTime: doseTime,
    triggerTime: trigger.toISOString(),
    notificationId: 'snooze-med-1-rt-1-snooze-1',
    snoozeCount: 1,
    isActive: true,
    createdAt: at(25, 23, 0).toISOString(),
  });
  const missedTimes = (
    now: Date,
    {
      medicine = nightMedicine,
      reminder = nightReminder,
      logs = [] as MedicineLog[],
      snoozes = [] as Snooze[],
    } = {}
  ) =>
    markMissedReminders([medicine], [reminder], logs, now, 60, snoozes).map(
      log => log.scheduledTime
    );

  it('yanıt süresi dolunca kayıt dozun kendi gününe yazılır', () => {
    expect(missedTimes(at(26, 0, 29))).toEqual([]);
    expect(missedTimes(at(26, 0, 30))).toEqual(['2026-12-25T23:30:00']);
    expect(missedTimes(at(26, 9, 0))).toEqual(['2026-12-25T23:30:00']);
  });

  it('ertesi günün dozu da kaçtıysa ikisi ayrı ayrı yazılır', () => {
    const reminder = { ...nightReminder, time: '08:00' };
    expect(missedTimes(at(26, 10, 0), { reminder })).toEqual([
      '2026-12-25T08:00:00',
      '2026-12-26T08:00:00',
    ]);
  });

  it.each([
    ['yerel', '2026-12-25T23:30:00'],
    ['UTC', at(25, 23, 30).toISOString()],
  ])('kaydı olan doz yeniden yazılmaz (%s saat biçimi)', (_name, scheduledTime) => {
    expect(missedTimes(at(26, 9, 0), { logs: [nightLog({ scheduledTime })] })).toEqual([]);
  });

  it('geç ertelenen akşam dozunda süre ertelemenin çalma anından sayılır', () => {
    const late = {
      reminder: { ...nightReminder, time: '22:30' },
      snoozes: [nightSnooze('2026-12-25T22:30:00', at(26, 0, 10))],
    };
    expect(missedTimes(at(26, 1, 9), late)).toEqual([]);
    expect(missedTimes(at(26, 1, 10), late)).toEqual(['2026-12-25T22:30:00']);
  });

  it('bir günün ertelemesi öteki günün dozunun süresini uzatmaz', () => {
    const reminder = { ...nightReminder, time: '08:00' };
    const snoozes = [nightSnooze('2026-12-26T08:00:00', at(26, 9, 30))];
    expect(missedTimes(at(26, 9, 40), { reminder, snoozes })).toEqual(['2026-12-25T08:00:00']);
  });

  it.each([
    ['ilaç o gün başlamamıştı', { startDate: '2026-12-26T00:00:00' }],
    [
      'o gün doz günü değildi',
      { scheduleType: 'specific_days' as const, specificDays: [at(26, 0, 0).getDay()] },
    ],
    ['ilaç doz saatinden sonra eklendi', { updatedAt: at(25, 23, 45).toISOString() }],
    ['ilaç sabah düzenlendi', { updatedAt: at(26, 8, 0).toISOString() }],
  ])('%s: önceki gün için kayıt yazılmaz', (_name, overrides) => {
    const medicine = { ...nightMedicine, ...overrides };
    expect(missedTimes(at(26, 9, 0), { medicine })).toEqual([]);
  });

  it('önceki günün kaydı artık olmayan bir saate aitse plan değişmiştir, kayıt yazılmaz', () => {
    const logs = [nightLog({ reminderTimeId: 'eski-saat', scheduledTime: '2026-12-25T21:00:00' })];
    expect(missedTimes(at(26, 9, 0), { logs })).toEqual([]);
  });

  it('başka ilacın eski saatli kaydı bu ilacı etkilemez', () => {
    const logs = [nightLog({ medicineId: 'med-2', reminderTimeId: 'eski-saat' })];
    expect(missedTimes(at(26, 9, 0), { logs })).toEqual(['2026-12-25T23:30:00']);
  });
});
