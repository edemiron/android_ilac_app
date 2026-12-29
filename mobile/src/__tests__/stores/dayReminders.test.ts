/**
 * Bir günün hatırlatmaları TEK yoldan okunur: şerit, kart ve hafta özeti aynı sayıyı görür.
 */
import { createDayReminderReader } from '../../stores/helpers/dayReminders';
import type { Medicine, MedicineLog, ReminderTime } from '../../types';

const WEDNESDAY = new Date(2026, 8, 9);
const THURSDAY = new Date(2026, 8, 10);
/** Aksi yazılmadıkça bugün Çarşamba'dır. */
const NOW = new Date(2026, 8, 9, 12, 0);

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

const summary = (day: ReturnType<ReturnType<typeof createDayReminderReader>>) =>
  day.map(({ reminderTime, log: record }) => [reminderTime.time, record?.status ?? null]);

describe('createDayReminderReader', () => {
  it('silinmiş hatırlatmanın kaydı bugünün dozlarına sayılmaz', () => {
    const read = createDayReminderReader(
      [medicine('m1')],
      [reminder('r1', 'm1', '08:00')],
      [log('silinmis', '2026-09-09T20:00:00', 'taken'), log('r1', '2026-09-09T08:00:00', 'taken')]
    );

    const day = read(WEDNESDAY, NOW);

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

    expect(read(WEDNESDAY, NOW).map(item => item.reminderTime.id)).toEqual(['r-aktif']);
    expect(read(new Date(2026, 8, 14), NOW).map(item => item.reminderTime.id)).toEqual([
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

    expect(read(WEDNESDAY, NOW)[0].log?.status).toBe('taken');
    expect(read(THURSDAY, NOW)[0].log).toBeUndefined();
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

    expect(read(WEDNESDAY, NOW)).toHaveLength(1);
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

    expect(read(WEDNESDAY, NOW).map(item => item.reminderTime.time)).toEqual([
      '07:30',
      '08:00',
      '13:00',
      '22:00',
    ]);
  });
});

describe('createDayReminderReader: önceki günler', () => {
  const LATER = new Date(2026, 8, 20, 12, 0);

  it('saati sonradan değişen ilacın o günkü dozu eski saatiyle görünür, yeni saati yazılmaz', () => {
    const read = createDayReminderReader(
      [medicine('m1')],
      [reminder('r1', 'm1', '09:30'), reminder('r2', 'm1', '21:00')],
      [log('r1', '2026-09-09T08:00:00', 'taken'), log('r2', '2026-09-09T20:00:00', 'missed')]
    );

    expect(summary(read(WEDNESDAY, LATER))).toEqual([
      ['08:00', 'taken'],
      ['20:00', 'missed'],
    ]);
    expect(summary(read(LATER, LATER))).toEqual([
      ['09:30', null],
      ['21:00', null],
    ]);
  });

  it('uyku düzeni değişince kayan saat, ilacın damgası eski kalsa da geçmişe yazılmaz', () => {
    const read = createDayReminderReader(
      [medicine('m1')],
      [reminder('r1', 'm1', '09:30')],
      [log('r1', '2026-09-09T08:00:00', 'taken')]
    );

    expect(read(THURSDAY, LATER)).toEqual([]);
  });

  it('duraklatılan ilacın kaydı kalır, kaydı olmayan günü boş görünür', () => {
    const read = createDayReminderReader(
      [medicine('m1', { isActive: false })],
      [reminder('r1', 'm1', '08:00')],
      [log('r1', '2026-09-09T08:00:00', 'taken')]
    );

    expect(summary(read(WEDNESDAY, LATER))).toEqual([['08:00', 'taken']]);
    expect(read(THURSDAY, LATER)).toEqual([]);
  });

  it('plana uyan günde kaydı olmayan doz da listelenir', () => {
    const read = createDayReminderReader(
      [medicine('m1')],
      [reminder('r1', 'm1', '08:00'), reminder('r2', 'm1', '20:00')],
      [log('r1', '2026-09-09T08:00:00', 'taken')]
    );

    expect(summary(read(WEDNESDAY, LATER))).toEqual([
      ['08:00', 'taken'],
      ['20:00', null],
    ]);
  });

  it('ilaca sonradan eklenen saat eski günlere "işaretlenmedi" diye yazılmaz', () => {
    const read = createDayReminderReader(
      [medicine('m1', { updatedAt: new Date(2026, 8, 15).toISOString() })],
      [reminder('r1', 'm1', '08:00'), reminder('r2', 'm1', '20:00')],
      [
        log('r1', '2026-09-09T08:00:00', 'taken'),
        log('r1', '2026-09-16T08:00:00', 'taken'),
        log('r2', '2026-09-16T20:00:00', 'taken'),
      ]
    );

    expect(summary(read(WEDNESDAY, LATER))).toEqual([['08:00', 'taken']]);
    // 08:00 o gün de vardı: kaydı yoksa bilinmiyordur.
    expect(summary(read(THURSDAY, LATER))).toEqual([['08:00', null]]);
    expect(summary(read(new Date(2026, 8, 17), LATER))).toEqual([
      ['08:00', null],
      ['20:00', null],
    ]);
  });

  it('hiç kaydı olmayan saat, ilaç o dozdan sonra değişmediyse işaretlenmemiş sayılır', () => {
    const read = createDayReminderReader(
      [medicine('m1', { updatedAt: new Date(2026, 8, 9, 14, 0).toISOString() })],
      [reminder('r1', 'm1', '08:00'), reminder('r2', 'm1', '20:00')],
      []
    );

    expect(summary(read(WEDNESDAY, LATER))).toEqual([['20:00', null]]);
    expect(summary(read(THURSDAY, LATER))).toEqual([
      ['08:00', null],
      ['20:00', null],
    ]);
  });

  it('bir saat silinince kayan kimlik, kaydı olan dozu ikinci kez yazdırmaz', () => {
    // 08:00 silindi: 14:00'ün kimliği "m1_1"den "m1_0"a kaydı.
    const read = createDayReminderReader(
      [medicine('m1')],
      [reminder('m1_0', 'm1', '14:00')],
      [log('m1_0', '2026-09-09T08:00:00', 'taken'), log('m1_1', '2026-09-09T14:00:00', 'taken')]
    );

    expect(summary(read(WEDNESDAY, LATER))).toEqual([
      ['08:00', 'taken'],
      ['14:00', 'taken'],
    ]);
  });

  it('silinen ilacın kaydı ve yanıtsız (pending) kayıt listeye girmez', () => {
    const read = createDayReminderReader(
      [medicine('m2')],
      [],
      [
        log('r1', '2026-09-09T08:00:00', 'taken'),
        { ...log('r2', '2026-09-09T09:00:00', 'pending'), medicineId: 'm2' },
      ]
    );

    expect(read(WEDNESDAY, LATER)).toEqual([]);
  });
});
