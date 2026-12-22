/**
 * Bakıcının gördüğü "bugünün dozları" hastanın Ana Sayfası ile aynı kurala uymalı:
 * etkin ilaç + o gün planlı + açık hatırlatma.
 */
import { selectDueReminderTimes } from '../../domain/caregiverSchedule';

// 23 Aralık 2026 Çarşamba
const TODAY = '2026-12-23';
const TZ = 'Europe/Istanbul';

const medicine = (fields: object = {}) => ({
  id: 'med-1',
  isActive: true,
  startDate: '2026-12-01T09:00:00.000Z',
  ...fields,
});
const reminder = (fields: object = {}) => ({
  id: 'rt-1',
  medicineId: 'med-1',
  time: '08:00',
  isEnabled: true,
  ...fields,
});
const dueIds = (
  medicines: object[],
  reminders: object[],
  today = TODAY,
  zone: string | null = TZ
) =>
  selectDueReminderTimes(medicines as never[], reminders as never[], today, zone).map(
    (rt: { id: string }) => rt.id
  );

describe('selectDueReminderTimes', () => {
  it('her gün alınan etkin ilacın açık hatırlatması bugünün dozudur', () => {
    expect(dueIds([medicine()], [reminder()])).toEqual(['rt-1']);
  });

  it.each([
    ['hatırlatma kapalı', medicine(), reminder({ isEnabled: false })],
    ['ilaç pasif', medicine({ isActive: false }), reminder()],
    ['ilaç silinmiş', medicine({ id: 'baska' }), reminder()],
    [
      'haftalık ilacın günü değil',
      medicine({ scheduleType: 'specific_days', specificDays: [1] }),
      reminder(),
    ],
    [
      'iki günde bir alınan ilacın ara günü',
      medicine({
        scheduleType: 'interval_days',
        intervalDays: 2,
        startDate: '2026-12-22T09:00:00Z',
      }),
      reminder(),
    ],
    ['tedavi dün bitmiş', medicine({ endDate: '2026-12-22' }), reminder()],
    ['tedavi yarın başlıyor', medicine({ startDate: '2026-12-24T09:00:00Z' }), reminder()],
  ])('%s → bugünün dozu değil', (_label, med, rt) => {
    expect(dueIds([med], [rt])).toEqual([]);
  });

  it('haftalık ilaç kendi gününde görünür', () => {
    const weekly = medicine({ scheduleType: 'specific_days', specificDays: [3] });
    expect(dueIds([weekly], [reminder()])).toEqual(['rt-1']);
  });

  it('gün aralığı hastanın saat dilimindeki başlangıç gününden sayılır', () => {
    // İstanbul'da 23 Aralık 00:30, UTC'de hâlâ 22 Aralık: hastanın ilk günü BUGÜN.
    const everyOtherDay = medicine({
      scheduleType: 'interval_days',
      intervalDays: 2,
      startDate: '2026-12-22T21:30:00.000Z',
    });
    expect(dueIds([everyOtherDay], [reminder()])).toEqual(['rt-1']);
    expect(dueIds([everyOtherDay], [reminder()], '2026-12-24')).toEqual([]);
  });

  it.each([
    ['başlangıç tarihi yok', undefined],
    ['başlangıç tarihi bozuk', 'tarih değil'],
    ['başlangıç tarihi Timestamp nesnesi', { seconds: 1, nanoseconds: 0 }],
  ])('%s → doz gizlenmez, program okunamaz hâle gelmez', (_label, startDate) => {
    // Bakıcının cihaz günü hastanın gününden ileride: "bugün" cihazdan alınmamalı.
    expect(dueIds([medicine({ startDate })], [reminder()], '2020-01-01')).toEqual(['rt-1']);
  });

  it('saat damgalı eski bitiş tarihi hastanın saat dilimindeki güne göre biter', () => {
    // Auckland'da 23 Aralık 00:30; bakıcının cihazında (ve UTC'de) hâlâ 22 Aralık.
    const lastDayIsToday = medicine({ endDate: '2026-12-22T11:30:00.000Z' });
    expect(dueIds([lastDayIsToday], [reminder()], TODAY, 'Pacific/Auckland')).toEqual(['rt-1']);
    expect(dueIds([lastDayIsToday], [reminder()], '2026-12-24', 'Pacific/Auckland')).toEqual([]);
  });

  it('etkinlik alanı taşımayan eski kayıt gizlenmez', () => {
    expect(
      dueIds([medicine({ isActive: undefined })], [reminder({ isEnabled: undefined })])
    ).toEqual(['rt-1']);
  });
});
