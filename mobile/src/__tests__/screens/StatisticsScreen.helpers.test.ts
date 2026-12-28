/**
 * StatisticsScreen helpers testleri.
 */

import { getAdherenceColor, countPendingDosesForDay } from '../../screens/StatisticsScreen/helpers';
import type { Medicine, MedicineLog, ReminderTime } from '../../types';

const mockColors = {
  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',
  textMuted: '#94A3B8',
};

describe('getAdherenceColor', () => {
  it('returns success for 80%+ rates', () => {
    expect(getAdherenceColor(100, mockColors)).toBe(mockColors.success);
    expect(getAdherenceColor(80, mockColors)).toBe(mockColors.success);
  });

  it('returns warning for 50-79% rates', () => {
    expect(getAdherenceColor(79, mockColors)).toBe(mockColors.warning);
    expect(getAdherenceColor(50, mockColors)).toBe(mockColors.warning);
  });

  it('returns error for 1-49% rates', () => {
    expect(getAdherenceColor(49, mockColors)).toBe(mockColors.error);
    expect(getAdherenceColor(1, mockColors)).toBe(mockColors.error);
  });

  it('returns textMuted for 0% rate', () => {
    expect(getAdherenceColor(0, mockColors)).toBe(mockColors.textMuted);
  });
});

describe('buildMedicineBreakdown', () => {
  const { buildMedicineBreakdown } = require('../../screens/StatisticsScreen/helpers');

  const med = (id: string, overrides: Record<string, unknown> = {}) => ({
    id,
    name: `Ilac ${id}`,
    dosage: '500mg',
    frequency: 1,
    color: '#0D9488',
    isActive: true,
    startDate: '2026-01-01',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    ...overrides,
  });
  const logEntry = (medicineId: string, status: string, n: number) => ({
    id: `${medicineId}-${status}-${n}`,
    medicineId,
    reminderTimeId: `rt-${medicineId}`,
    scheduledTime: `2026-11-${String(n).padStart(2, '0')}T08:00:00`,
    status,
  });

  it('kaydi olmayan ilac icin %100 UYDURMAZ: hasData=false', () => {
    const [item] = buildMedicineBreakdown([med('a')], []);
    expect(item.hasData).toBe(false);
    expect(item.total).toBe(0);
    expect(item.adherenceRate).not.toBe(100);
  });

  it('orani PLANLANAN doza gore hesaplar (alinan / alinan+atlanan+kacirilan)', () => {
    const logs = [
      logEntry('a', 'taken', 1),
      logEntry('a', 'taken', 2),
      logEntry('a', 'skipped', 3),
      logEntry('a', 'missed', 4),
    ];
    const [item] = buildMedicineBreakdown([med('a')], logs);
    expect(item).toMatchObject({
      taken: 2,
      skipped: 1,
      missed: 1,
      total: 4,
      hasData: true,
      adherenceRate: 50,
    });
  });

  it('bekleyen (pending) kayitlari paydaya katmaz', () => {
    const logs = [logEntry('a', 'taken', 1), logEntry('a', 'pending', 2)];
    const [item] = buildMedicineBreakdown([med('a')], logs);
    expect(item.total).toBe(1);
    expect(item.adherenceRate).toBe(100);
  });

  it('pasif ilaci yalnizca bu donemde kaydi varsa listeler', () => {
    const logs = [logEntry('b', 'taken', 1)];
    const list = buildMedicineBreakdown(
      [med('a', { isActive: false }), med('b', { isActive: false })],
      logs
    );
    expect(list.map((i: { medicineId: string }) => i.medicineId)).toEqual(['b']);
  });

  it('en cok planli dozu olan ilac ustte', () => {
    const logs = [logEntry('b', 'taken', 1), logEntry('b', 'missed', 2), logEntry('a', 'taken', 1)];
    const list = buildMedicineBreakdown([med('a'), med('b')], logs);
    expect(list.map((i: { medicineId: string }) => i.medicineId)).toEqual(['b', 'a']);
  });
});

describe('countPendingDosesForDay', () => {
  const day = new Date(2026, 11, 20, 12, 0, 0);
  const med = (over: Partial<Medicine> = {}): Medicine =>
    ({
      id: 'm1',
      name: 'Test',
      isActive: true,
      startDate: '2026-12-20T00:00:00',
      createdAt: '2026-12-20T00:00:00',
      ...over,
    }) as Medicine;
  const rt = (id: string, time: string, over: Partial<ReminderTime> = {}): ReminderTime => ({
    id,
    medicineId: 'm1',
    time,
    isEnabled: true,
    ...over,
  });
  const log = (reminderTimeId: string, scheduledTime: string): MedicineLog =>
    ({
      id: `l-${reminderTimeId}`,
      medicineId: 'm1',
      reminderTimeId,
      scheduledTime,
      status: 'taken',
    }) as MedicineLog;
  const times = [rt('r1', '08:00'), rt('r2', '14:30'), rt('r3', '21:00')];

  it('log olmayan planli dozlarin hepsi bekleyen sayilir (yeni ilac, bugun: 0/3)', () => {
    expect(countPendingDosesForDay([med()], times, [], day)).toBe(3);
  });

  it("log'u olan doz bekleyenden duser", () => {
    const logs = [log('r1', '2026-12-20T08:00:00')];
    expect(countPendingDosesForDay([med()], times, logs, day)).toBe(2);
  });

  it("baska gunun log'u bugunun dozunu cozumlenmis saymaz", () => {
    const logs = [log('r1', '2026-12-19T08:00:00')];
    expect(countPendingDosesForDay([med()], times, logs, day)).toBe(3);
  });

  it('pasif ilac, kapali hatirlatma ve henuz baslamamis ilac sayilmaz', () => {
    expect(countPendingDosesForDay([med({ isActive: false })], times, [], day)).toBe(0);
    expect(
      countPendingDosesForDay([med()], [rt('r1', '08:00', { isEnabled: false })], [], day)
    ).toBe(0);
    expect(
      countPendingDosesForDay([med({ startDate: '2026-12-25T00:00:00' })], times, [], day)
    ).toBe(0);
  });

  it('baska ilacin hatirlatmasi sayilmaz', () => {
    expect(
      countPendingDosesForDay([med()], [rt('x', '09:00', { medicineId: 'm2' })], [], day)
    ).toBe(0);
  });
});
