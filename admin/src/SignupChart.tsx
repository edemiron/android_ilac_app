import { useState } from 'react';
import { formatDay, formatNumber } from './format';
import type { DayCount } from './types';

/** Üst sınırı ikiye tam bölünen, okunması kolay bir sayıya yuvarlar. */
export function niceMax(value: number): number {
  if (value <= 2) return 2;
  const power = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 4, 6, 8, 10].find(candidate => candidate * power >= value)!;
  return Math.max(2, step * power);
}

export function SignupChart({ data }: { data: DayCount[] }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const top = niceMax(Math.max(...data.map(d => d.count)));
  const total = data.reduce((sum, d) => sum + d.count, 0);
  const active = hovered === null ? null : data[hovered];

  return (
    <section className="panel" aria-labelledby="signups-title">
      <header className="panel-head">
        <h2 id="signups-title">Günlük yeni kayıt</h2>
        <p>{total === 0 ? 'Son 30 günde yeni kayıt yok' : `Son 30 günde ${formatNumber(total)} kayıt`}</p>
      </header>
      <div className="chart" aria-hidden="true" onMouseLeave={() => setHovered(null)}>
        <div className="grid">
          {[top, top / 2, 0].map(tick => (
            <span key={tick}>{formatNumber(tick)}</span>
          ))}
        </div>
        <div className="columns">
          {data.map((d, index) => (
            <div key={d.day} className="column" onMouseEnter={() => setHovered(index)}>
              <div className="bar" style={{ height: `${(d.count / top) * 100}%` }} />
            </div>
          ))}
          {active && (
            <div className="tooltip" style={{ left: `${((hovered! + 0.5) / data.length) * 100}%` }}>
              <strong>{formatNumber(active.count)}</strong> {formatDay(active.day)}
            </div>
          )}
        </div>
        <div className="axis">
          <span>{formatDay(data[0].day)}</span>
          <span>{formatDay(data[Math.floor(data.length / 2)].day)}</span>
          <span>{formatDay(data[data.length - 1].day)}</span>
        </div>
      </div>
      <details>
        <summary>Tablo olarak göster</summary>
        <table>
          <thead>
            <tr><th scope="col">Gün</th><th scope="col">Yeni kayıt</th></tr>
          </thead>
          <tbody>
            {[...data].reverse().map(d => (
              <tr key={d.day}><th scope="row">{formatDay(d.day)}</th><td>{formatNumber(d.count)}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}
