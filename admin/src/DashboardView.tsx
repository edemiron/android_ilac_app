import type { ReactNode } from 'react';
import { formatDay, formatNumber } from './format';
import { SignupChart } from './SignupChart';
import type { HistoryRow, Snapshot, Windows } from './types';

function Stat({ label, value, note }: { label: string; value: ReactNode; note: string }) {
  return (
    <section className="stat">
      <h2>{label}</h2>
      <p className="value">{value}</p>
      <p className="note">{note}</p>
    </section>
  );
}

function WindowRow({ label, windows }: { label: string; windows: Windows }) {
  return (
    <tr>
      <th scope="row">{label}</th>
      <td>{formatNumber(windows.d1)}</td>
      <td>{formatNumber(windows.d7)}</td>
      <td>{formatNumber(windows.d30)}</td>
    </tr>
  );
}

function History({ rows }: { rows: HistoryRow[] }) {
  return (
    <section className="panel">
      <header className="panel-head">
        <h2>Gün gün özet</h2>
        <p>Günler UTC’ye göre: Türkiye saatiyle 03.00’te başlar</p>
      </header>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">Gün</th>
              <th scope="col">Toplam</th>
              <th scope="col">Aktif (24 saat)</th>
              <th scope="col">SOS (toplam)</th>
              <th scope="col">Yapay zekâ çağrısı</th>
            </tr>
          </thead>
          <tbody>
            {[...rows].reverse().map(row => (
              <tr key={row.day}>
                <th scope="row">{formatDay(row.day)}</th>
                <td>{formatNumber(row.total)}</td>
                <td>{formatNumber(row.active)}</td>
                <td>{formatNumber(row.sosTotal)}</td>
                <td>{formatNumber(row.aiCalls)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function DashboardView({ latest, history }: { latest: Snapshot; history: HistoryRow[] }) {
  const { users, ai, premium } = latest;
  return (
    <>
      <div className="stats">
        <Stat label="Toplam kullanıcı" value={formatNumber(users.total)} note="Misafirler sayılamaz" />
        <Stat
          label="Premium"
          value={premium.connected ? formatNumber(premium.count) : <span className="muted">Henüz bağlı değil</span>}
          note={premium.connected ? 'Etkin abonelik' : 'Satın alma eklenince sayılacak'}
        />
        <Stat label="Bakıcı ilişkisi" value={formatNumber(latest.activeRelationships)} note="Şu an etkin olanlar" />
        <Stat label="SOS kaydı" value={formatNumber(latest.sosTotal)} note="Bugüne kadar, silinen hesaplar hariç" />
        <Stat label="Yapay zekâ çağrısı" value={formatNumber(ai.calls)} note={`${formatDay(latest.day)} · ${formatNumber(ai.users)} kullanıcı`} />
      </div>

      <section className="panel">
        <header className="panel-head">
          <h2>Kullanıcı hareketi</h2>
          <p>Aktiflik, oturumun son yenilenme zamanından yaklaşık hesaplanır</p>
        </header>
        <table>
          <thead>
            <tr>
              <td />
              <th scope="col">24 saat</th>
              <th scope="col">7 gün</th>
              <th scope="col">30 gün</th>
            </tr>
          </thead>
          <tbody>
            <WindowRow label="Yeni kayıt" windows={users.created} />
            <WindowRow label="Aktif" windows={users.active} />
          </tbody>
        </table>
      </section>

      <SignupChart data={users.signupsByDay} />
      <History rows={history} />
    </>
  );
}
