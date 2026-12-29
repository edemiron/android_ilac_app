/** Rapor hesabı: dönem, vakit, hafta ve ilaç ayrımı; oranı olmayan yerde sayı uydurulmaz. */
import {
  buildReport,
  reportRange,
  type ReportDays,
} from '../../../screens/StatisticsScreen/report';
import type { MedicineLog } from '../../../types';
import { createMedicine, createMedicineLog } from '../../helpers/factories';

const NOW = new Date(2026, 11, 29, 14, 10);
const beloc = createMedicine({ id: 'm1', name: 'Beloc' });
const glifor = createMedicine({ id: 'm2', name: 'Glifor' });

const log = (
  scheduledTime: string,
  status: MedicineLog['status'],
  medicineId = 'm1'
): MedicineLog =>
  createMedicineLog({
    id: `${medicineId}-${scheduledTime}`,
    medicineId,
    reminderTimeId: `${medicineId}_${scheduledTime.slice(11, 16)}`,
    scheduledTime,
    status,
  });

const report = (logs: MedicineLog[], days: ReportDays = 7, medicines = [beloc, glifor]) =>
  buildReport(medicines, logs, days, NOW);

describe('dönem', () => {
  it('bugün dahil son N gündür: ilk günün sabahı içeride, bir önceki gün dışarıda', () => {
    expect(reportRange(7, NOW)).toEqual({
      start: new Date(2026, 11, 23),
      end: new Date(2026, 11, 29, 23, 59, 59, 999),
    });
    const logs = [
      log('2026-12-22T22:00:00', 'missed'),
      log('2026-12-23T00:30:00', 'taken'),
      // Vaktinden önce alınmış bugünkü doz.
      log('2026-12-29T22:00:00', 'taken'),
    ];
    expect(report(logs)).toMatchObject({ taken: 2, missed: 0, planned: 2, rate: 100 });
  });

  it('oran alınan / (alınan + atlanan + kaçan); yanıtsız kayıt paydaya girmez', () => {
    const logs = [
      log('2026-12-28T08:00:00', 'taken'),
      log('2026-12-28T12:00:00', 'skipped'),
      log('2026-12-28T20:00:00', 'missed'),
      log('2026-12-29T08:00:00', 'taken'),
      log('2026-12-29T20:00:00', 'pending'),
    ];
    expect(report(logs)).toMatchObject({ taken: 2, skipped: 1, missed: 1, planned: 4, rate: 50 });
  });

  it('kayıt yoksa oran yoktur, %0 yazılmaz', () => {
    expect(report([])).toMatchObject({ rate: null, hasData: false, change: null, slots: [] });
  });
});

describe('önceki dönemle fark', () => {
  const current = [log('2026-12-29T08:00:00', 'taken')];
  const previous = [log('2026-12-16T08:00:00', 'taken'), log('2026-12-17T08:00:00', 'missed')];

  it('önceki dönem baştan kullanıldıysa puan farkı verilir', () => {
    expect(report([...previous, ...current]).change).toBe(50);
  });

  it('uygulama önceki dönemin ortasında kurulduysa karşılaştırma yapılmaz', () => {
    expect(report([previous[1], ...current]).change).toBeNull();
  });
});

describe('vakitler', () => {
  const evening = (day: number, status: MedicineLog['status']) =>
    log(`2026-12-${day}T19:30:00`, status);
  const night = (day: number, status: MedicineLog['status']) =>
    log(`2026-12-${day}T22:30:00`, status);

  it('yalnız kaydı olan vakitler gün sırasıyla gelir', () => {
    const { slots } = report([night(28, 'taken'), log('2026-12-28T08:00:00', 'missed')]);
    expect(slots.map(({ key, share }) => [key, share.rate])).toEqual([
      ['morning', 0],
      ['night', 100],
    ]);
  });

  it('en çok kaçan vakit iki kaçıştan başlar; atlanan doz kaçış sayılmaz', () => {
    expect(report([evening(27, 'missed'), evening(28, 'missed')]).weakestSlot).toBe('evening');
    expect(report([evening(28, 'missed')]).weakestSlot).toBeNull();
    expect(report([evening(27, 'skipped'), evening(28, 'skipped')]).weakestSlot).toBeNull();
  });

  it('eşitlikte bir vakit öne çıkarılmaz', () => {
    const logs = [27, 28].flatMap(day => [evening(day, 'missed'), night(day, 'missed')]);
    expect(report(logs).weakestSlot).toBeNull();
  });
});

describe('sütunlar', () => {
  it('7 günde her gün, en eskisi başta; kaydı olmayan günün oranı yoktur', () => {
    const { columns } = report([
      log('2026-12-23T08:00:00', 'missed'),
      log('2026-12-29T08:00:00', 'taken'),
    ]);
    expect(columns.map(({ rate }) => rate)).toEqual([0, null, null, null, null, null, 100]);
    expect(columns[0].start.getDate()).toBe(23);
  });

  it('30 günde 4, 90 günde 12 hafta; son sütun bugünle biter', () => {
    const logs = [log('2026-12-22T08:00:00', 'missed'), log('2026-12-23T08:00:00', 'taken')];
    const month = report(logs, 30).columns;
    expect(month.map(({ rate }) => rate)).toEqual([null, null, 0, 100]);
    expect(month[3].start.getDate()).toBe(23);
    expect(month[3].end.getDate()).toBe(29);
    expect(report(logs, 90).columns).toHaveLength(12);
  });
});

describe('ilaçlar', () => {
  it('en düşük oran başta, kaydı olmayan ilaç oransız olarak sonda', () => {
    const newer = createMedicine({ id: 'm3', name: 'Yeni' });
    const { medicines } = report(
      [log('2026-12-28T08:00:00', 'taken'), log('2026-12-28T13:00:00', 'missed', 'm2')],
      7,
      [newer, beloc, glifor]
    );
    expect(medicines.map(({ medicine, share }) => [medicine.name, share.rate])).toEqual([
      ['Glifor', 0],
      ['Beloc', 100],
      ['Yeni', null],
    ]);
  });

  it('duraklatılan ilaç yalnız bu dönemde kaydı varsa listelenir', () => {
    const paused = [beloc, glifor].map(medicine => ({ ...medicine, isActive: false }));
    const { medicines } = report([log('2026-12-28T08:00:00', 'taken')], 7, paused);
    expect(medicines.map(({ medicine }) => medicine.name)).toEqual(['Beloc']);
  });
});
