import { formatDay, formatNumber } from './format';
import type { Point } from './trend';

const WIDTH = 160;
const HEIGHT = 36;
const PAD = 5;

/** Tek ölçümün son 30 günlük eğilimi. Kesin sayılar “Gün gün” tablosundadır. */
export function Sparkline({ label, points }: { label: string; points: Point[] }) {
  if (points.length < 2) return <span className="soft">İkinci günden sonra çizilir</span>;

  const values = points.map(p => p.value);
  const min = Math.min(...values);
  const range = Math.max(...values) - min;
  const coords = values.map((value, i) => [
    PAD + (i / (values.length - 1)) * (WIDTH - 2 * PAD),
    range === 0 ? HEIGHT / 2 : HEIGHT - PAD - ((value - min) / range) * (HEIGHT - 2 * PAD),
  ]);
  const [endX, endY] = coords.at(-1)!;
  const first = points[0];
  const last = points.at(-1)!;
  const summary = `${label}: ${formatDay(first.day)} ${formatNumber(first.value)}, ${formatDay(last.day)} ${formatNumber(last.value)}`;

  return (
    <svg className="spark" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} width={WIDTH} height={HEIGHT} role="img" aria-label={summary}>
      <title>{summary}</title>
      <polyline points={coords.map(c => c.join(',')).join(' ')} />
      <circle cx={endX} cy={endY} r="4" />
    </svg>
  );
}
