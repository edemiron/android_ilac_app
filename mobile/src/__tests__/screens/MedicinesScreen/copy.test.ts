import { getMedicinesCopy } from '../../../screens/MedicinesScreen/copy';
import { createMedicine } from '../../helpers/factories';

const tr = getMedicinesCopy('tr');
const en = getMedicinesCopy('en');

describe('İlaçlarım metinleri', () => {
  it.each([
    [{ scheduleType: 'daily' as const }, null, null],
    [{}, null, null],
    [
      { scheduleType: 'specific_days' as const, specificDays: [0, 5, 1] },
      'Yalnız pazartesi, cuma ve pazar',
      'Only Monday, Friday and Sunday',
    ],
    [{ scheduleType: 'specific_days' as const, specificDays: [0, 1, 2, 3, 4, 5, 6] }, null, null],
    [{ scheduleType: 'specific_days' as const, specificDays: [] }, null, null],
    [{ scheduleType: 'interval_days' as const, intervalDays: 3 }, '3 günde bir', 'Every 3 days'],
    [{ scheduleType: 'interval_days' as const, intervalDays: 1 }, null, null],
    [
      { scheduleType: 'cycle' as const },
      '21 gün kullanılır, 7 gün ara verilir',
      '21 days on, 7 days off',
    ],
    [{ scheduleType: 'cycle' as const, cycleDaysOn: 5, cycleDaysOff: 0 }, null, null],
  ])('takvim: %j', (schedule, expectedTr, expectedEn) => {
    const medicine = createMedicine(schedule);
    expect(tr.schedule(medicine)).toBe(expectedTr);
    expect(en.schedule(medicine)).toBe(expectedEn);
  });

  it('seçilmemiş talimat yazılmaz, izin gibi okunmasın', () => {
    expect(tr.instruction(createMedicine({ instructions: 'any_time' }))).toBeNull();
    expect(tr.instruction(createMedicine({ instructions: undefined }))).toBeNull();
    expect(tr.instruction(createMedicine({ instructions: 'after_meal' }))).toBe('Yemekten sonra');
  });

  it('bitiş tarihi formdaki gibi, yerel güne göre yazılır', () => {
    expect(tr.endDate(createMedicine({ endDate: undefined }))).toBeNull();
    expect(tr.endDate(createMedicine({ endDate: 'bozuk' }))).toBeNull();
    expect(tr.endDate(createMedicine({ endDate: '2027-01-05' }))).toBe('Bitiş: 05.01.2027');
    expect(en.endDate(createMedicine({ endDate: '2027-01-05' }))).toBe('Ends: 2027-01-05');
  });

  it('silme onayı ilacı adıyla sorar ve geri alınamayacağını söyler', () => {
    expect(tr.deleteTitle(['Parol'])).toBe('Parol silinsin mi?');
    expect(tr.deleteTitle(['Parol', 'Beloc'])).toBe('2 ilaç silinsin mi?');
    expect(tr.deleteText).toContain('geri alınamaz');
    expect(en.deleteTitle(['Parol', 'Beloc'])).toBe('Delete 2 medicines?');
  });
});
