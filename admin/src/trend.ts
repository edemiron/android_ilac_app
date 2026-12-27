export interface Point { day: string; value: number }

const DAY_MS = 86_400_000;
const daysBefore = (day: string, count: number) => new Date(Date.parse(day) - count * DAY_MS).toISOString().slice(0, 10);

/** Son değerin `days` gün öncesine göre farkı; o kadar eski özet yoksa `null`. */
export function changeOver(points: Point[], days: number): number | null {
  const last = points.at(-1);
  if (!last) return null;
  const from = daysBefore(last.day, days);
  const base = points.filter(p => p.day <= from).at(-1);
  return base ? last.value - base.value : null;
}

/** Son `days` günün toplamı (son gün dahil). */
export function sumOver(points: Point[], days: number): number {
  const last = points.at(-1);
  if (!last) return 0;
  const from = daysBefore(last.day, days);
  return points.filter(p => p.day > from).reduce((sum, p) => sum + p.value, 0);
}
