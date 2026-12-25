import { useState } from 'react';
import { formatDay, formatNumber } from './format';
import type { DayCount } from './types';

/** Her gün bir kapsül; doluluk, dönemin en yüksek gününe göredir. */
export function SignupChart({ data }: { data: DayCount[] }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const peak = Math.max(...data.map(d => d.count));
  const total = data.reduce((sum, d) => sum + d.count, 0);
  const active = hovered === null ? null : data[hovered];

  return (
    <section className="block" aria-labelledby="signups-title">
      <h2 id="signups-title">Günlük yeni kayıt</h2>
      <p className="soft">
        {total === 0
          ? 'Son 30 günde yeni kayıt yok.'
          : `Son 30 günde ${formatNumber(total)} kayıt. Tam dolu kapsül ${formatNumber(peak)} kayıt demek.`}
      </p>
      <div className="blister" aria-hidden="true" onMouseLeave={() => setHovered(null)}>
        {data.map((d, index) => (
          <div key={d.day} className="cell" onMouseEnter={() => setHovered(index)}>
            <div className="capsule">
              <div className="fill" style={{ height: peak === 0 ? 0 : `${(d.count / peak) * 100}%` }} />
            </div>
          </div>
        ))}
      </div>
      <div className="axis soft" aria-hidden="true">
        <span>{formatDay(data[0].day)}</span>
        <span className="readout">{active && `${formatDay(active.day)}: ${formatNumber(active.count)} kayıt`}</span>
        <span>{formatDay(data[data.length - 1].day)}</span>
      </div>
      <details>
        <summary>Tablo olarak göster</summary>
        <table>
          <thead>
            <tr><th scope="col">Gün</th><th scope="col" className="num">Yeni kayıt</th></tr>
          </thead>
          <tbody>
            {[...data].reverse().map(d => (
              <tr key={d.day}><th scope="row">{formatDay(d.day)}</th><td className="num">{formatNumber(d.count)}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}
