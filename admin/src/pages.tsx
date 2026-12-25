import type { ReactNode } from 'react';
import { formatChange, formatDay, formatNumber } from './format';
import { SignupChart } from './SignupChart';
import { Sparkline } from './Sparkline';
import { changeOver, sumOver, type Point } from './trend';
import type { HistoryRow, Snapshot, Windows } from './types';

export interface PageProps { latest: Snapshot; history: HistoryRow[] }

type Metric = 'total' | 'active' | 'activeRelationships' | 'sosTotal' | 'aiCalls';
const pointsOf = (history: HistoryRow[], metric: Metric): Point[] => history.map(row => ({ day: row.day, value: row[metric] }));

function MetricRow({ label, note, value, week, points }: { label: string; note: string; value: number; week: ReactNode; points: Point[] }) {
  return (
    <tr>
      <th scope="row">{label}<span className="soft">{note}</span></th>
      <td className="now">{formatNumber(value)}</td>
      <td className="week">{week}</td>
      <td className="trend"><Sparkline label={label} points={points} /></td>
    </tr>
  );
}

function Change({ points }: { points: Point[] }) {
  const change = changeOver(points, 7);
  return change === null ? <span className="soft">Veri birikiyor</span> : formatChange(change);
}

export function OverviewPage({ latest, history }: PageProps) {
  const { users, ai, premium } = latest;
  const relationships = pointsOf(history, 'activeRelationships');
  const sos = pointsOf(history, 'sosTotal');
  const aiCalls = pointsOf(history, 'aiCalls');
  return (
    <>
      <table className="metrics">
        <thead>
          <tr>
            <th scope="col">Ölçüm</th>
            <th scope="col">Şimdi</th>
            <th scope="col">Son 7 gün</th>
            <th scope="col" className="trend">Son 30 gün</th>
          </tr>
        </thead>
        <tbody>
          <MetricRow label="Toplam kullanıcı" note="Misafirler sayılamaz" value={users.total} week={`${formatNumber(users.created.d7)} yeni kayıt`} points={pointsOf(history, 'total')} />
          <MetricRow label="Aktif kullanıcı" note="Son 24 saat, yaklaşık" value={users.active.d1} week={`${formatNumber(users.active.d7)} kişi`} points={pointsOf(history, 'active')} />
          <MetricRow label="Bakıcı ilişkisi" note="Şu an etkin olanlar" value={latest.activeRelationships} week={<Change points={relationships} />} points={relationships} />
          <MetricRow label="SOS kaydı" note="Silinen hesaplar hariç" value={latest.sosTotal} week={<Change points={sos} />} points={sos} />
          <MetricRow label="Yapay zekâ çağrısı" note={formatDay(latest.day)} value={ai.calls} week={`${formatNumber(sumOver(aiCalls, 7))} çağrı`} points={aiCalls} />
          <tr>
            <th scope="row">Premium</th>
            {premium.connected ? (
              <td className="now" colSpan={3}>{formatNumber(premium.count)}</td>
            ) : (
              <td className="soft" colSpan={3}>Satın alma henüz bağlı değil</td>
            )}
          </tr>
        </tbody>
      </table>
      <SignupChart data={users.signupsByDay} />
    </>
  );
}

function WindowRow({ label, windows }: { label: string; windows: Windows }) {
  return (
    <tr>
      <th scope="row">{label}</th>
      <td className="num">{formatNumber(windows.d1)}</td>
      <td className="num">{formatNumber(windows.d7)}</td>
      <td className="num">{formatNumber(windows.d30)}</td>
    </tr>
  );
}

function DailyTable({ history, columns }: { history: HistoryRow[]; columns: [string, Metric][] }) {
  return (
    <section className="block">
      <h2>Gün gün</h2>
      <p className="soft">Günler Türkiye saatiyle 03.00’te başlar.</p>
      <table>
        <thead>
          <tr>
            <th scope="col">Gün</th>
            {columns.map(([title]) => <th key={title} scope="col" className="num">{title}</th>)}
          </tr>
        </thead>
        <tbody>
          {[...history].reverse().map(row => (
            <tr key={row.day}>
              <th scope="row">{formatDay(row.day)}</th>
              {columns.map(([title, metric]) => <td key={title} className="num">{formatNumber(row[metric])}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export function UsersPage({ latest, history }: PageProps) {
  return (
    <>
      <table>
        <thead>
          <tr>
            <th scope="col">Hareket</th>
            <th scope="col" className="num">24 saat</th>
            <th scope="col" className="num">7 gün</th>
            <th scope="col" className="num">30 gün</th>
          </tr>
        </thead>
        <tbody>
          <WindowRow label="Yeni kayıt" windows={latest.users.created} />
          <WindowRow label="Aktif" windows={latest.users.active} />
        </tbody>
      </table>
      <SignupChart data={latest.users.signupsByDay} />
      <DailyTable history={history} columns={[['Toplam', 'total'], ['Aktif', 'active'], ['Bakıcı ilişkisi', 'activeRelationships']]} />
    </>
  );
}

export function AiPage({ latest, history }: PageProps) {
  const { calls, users } = latest.ai;
  return (
    <>
      <p className="lead">
        {calls === 0
          ? `${formatDay(latest.day)} günü yapay zekâ hiç çağrılmadı.`
          : `${formatDay(latest.day)} günü ${formatNumber(users)} kullanıcı ${formatNumber(calls)} çağrı yaptı.`}
      </p>
      <p className="soft">Her kullanıcı günde en çok 60 çağrı yapabilir. Hata ve maliyet bilgisi henüz toplanmıyor.</p>
      <DailyTable history={history} columns={[['Çağrı', 'aiCalls']]} />
    </>
  );
}
