import { expect, test } from 'vitest';
import { changeOver, sumOver } from './trend';

const rows = Array.from({ length: 10 }, (_, i) => ({ day: `2026-12-${11 + i}`, value: 100 + i * 2 }));

test('yedi gün önceki özetle fark alınır', () => {
  expect(changeOver(rows, 7)).toBe(14);
});

test('yedi gün önceki özet eksikse ondan önceki en yakın gün kullanılır', () => {
  expect(changeOver(rows.filter(r => r.day !== '2026-12-13'), 7)).toBe(16);
});

test('yeterince eski özet yoksa fark uydurulmaz', () => {
  expect(changeOver(rows.slice(-5), 7)).toBeNull();
  expect(changeOver([], 7)).toBeNull();
});

test('toplam yalnız son yedi günü kapsar', () => {
  expect(sumOver(rows, 7)).toBe(106 + 108 + 110 + 112 + 114 + 116 + 118);
});
