/**
 * Bir günün hatırlatmaları TEK yoldan okunur: şerit, kart ve hafta özeti aynı sayıyı görür.
 */
import { createDayReminderReader } from '../../stores/helpers/dayReminders';
import type { Medicine, MedicineLog, ReminderTime } from '../../types';

const WEDNESDAY = new Date(2026, 8, 9);
const THURSDAY = new Date(2026, 8, 10);

const medicine = (id: string, patch: Partial<Medicine> = {}): Medicine => ({
  id,
  name: `İlaç ${id}`,
  dosage: '1 tablet',
  frequency: 1,
  color: '#14B8A6',
  startDate: '2026-01-01',
  isActive: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...patch,
});

const reminder = (
  id: string,
  medicineId: string,
  time: string,
  patch: Partial<ReminderTime> = {}
): ReminderTime => ({ id, medicineId, time, isEnabled: true, ...patch });

const log = (reminderTimeId: string, scheduledTime: string, status: MedicineLog['status']) =>
  ({
    id: `log-${reminderTimeId}-${scheduledTime}`,
    medicineId: 'm1',
    reminderTimeId,
    scheduledTime,
    status,
  }) as MedicineLog;

describe('createDayReminderReader', () => {
  it('silinmiş hatırlatmanın kaydı hiçbir güne sayılmaz', () => {
    const read = createDayReminderReader(
      [medicine('m1')],
      [reminder('r1', 'm1', '08:00')],
      [log('silinmis', '2026-09-09T20:00:00', 'taken'), log('r1', '2026-09-09T08:00:00', 'taken')]
    );

    const day = read(WEDNESDAY);

    expect(day).toHaveLength(1);
    expect(day[0].reminderTime.id).toBe('r1');
    expect(day.filter(item => item.log?.status === 'taken')).toHaveLength(1);
  });

  it('pasif ilaç, kapalı saat ve o gün planlı olmayan ilaç listeye girmez', () => {
    const read = createDayReminderReader(
      [
        medicine('aktif'),
        medicine('pasif', { isActive: false }),
        // 0 = Pazar, 1 = Pazartesi; 9 Eylül 2026 Çarşamba
        medicine('pazartesi', { scheduleType: 'specific_days', specificDays: [1] }),
      ],
      [
        reminder('r-aktif', 'aktif', '08:00'),
        reminder('r-kapali', 'aktif', '12:00', { isEnabled: false }),
        reminder('r-pasif', 'pasif', '09:00'),
        reminder('r-pazartesi', 'pazartesi', '10:00'),
      ],
      []
    );

    expect(read(WEDNESDAY).map(item => item.reminderTime.id)).toEqual(['r-aktif']);
    expect(read(new Date(2026, 8, 14)).map(item => item.reminderTime.id)).toEqual([
      'r-aktif',
      'r-pazartesi',
    ]);
  });

  it('UTC (Z) yazılmış kayıt yerel günün dozuna düşer, başka güne sızmaz', () => {
    const utcWritten = new Date(2026, 8, 9, 8, 0).toISOString();
    const read = createDayReminderReader(
      [medicine('m1')],
      [reminder('r1', 'm1', '08:00')],
      [log('r1', utcWritten, 'taken')]
    );

    expect(read(WEDNESDAY)[0].log?.status).toBe('taken');
    expect(read(THURSDAY)[0].log).toBeUndefined();
  });

  it('aynı doz için hem yerel hem UTC kayıt varsa tek doz sayılır', () => {
    const read = createDayReminderReader(
      [medicine('m1')],
      [reminder('r1', 'm1', '08:00')],
      [
        log('r1', '2026-09-09T08:00:00', 'taken'),
        log('r1', new Date(2026, 8, 9, 8, 0).toISOString(), 'taken'),
      ]
    );

    expect(read(WEDNESDAY)).toHaveLength(1);
  });

  it('dozları ilaç sırasına değil saate göre sıralar', () => {
    const read = createDayReminderReader(
      [medicine('a'), medicine('b')],
      [
        reminder('a-gece', 'a', '22:00'),
        reminder('b-sabah', 'b', '07:30'),
        reminder('a-sabah', 'a', '08:00'),
        reminder('b-oglen', 'b', '13:00'),
      ],
      []
    );

    expect(read(WEDNESDAY).map(item => item.reminderTime.time)).toEqual([
      '07:30',
      '08:00',
      '13:00',
      '22:00',
    ]);
  });
});
