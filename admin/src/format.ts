const numbers = new Intl.NumberFormat('tr-TR');
const days = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const moments = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium', timeStyle: 'short' });

export const formatNumber = (value: number) => numbers.format(value);
export const formatDay = (day: string) => days.format(new Date(`${day}T00:00:00Z`));
export const formatMoment = (ms: number) => moments.format(new Date(ms));

export function formatChange(change: number): string {
  if (change === 0) return 'Değişmedi';
  return `${change > 0 ? '+' : '−'}${formatNumber(Math.abs(change))}`;
}
