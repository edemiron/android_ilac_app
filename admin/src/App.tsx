import { useCallback, useEffect, useState } from 'react';
import { formatMoment } from './format';
import { AiPage, OverviewPage, UsersPage } from './pages';
import type { AdminApi, Dashboard, PanelUser } from './types';
import { useHashPage } from './useHashPage';

const PAGES = [
  { id: 'ozet', title: 'Özet', View: OverviewPage },
  { id: 'kullanicilar', title: 'Kullanıcılar', View: UsersPage },
  { id: 'yapay-zeka', title: 'Yapay zekâ', View: AiPage },
];

function describeError(error: unknown): string {
  const code = (error as { code?: string }).code ?? '';
  if (code === 'functions/permission-denied') return 'Bu hesabın yönetici yetkisi yok. Başka bir hesapla girmek için çıkış yap.';
  if (code === 'functions/unauthenticated') return 'Oturum ya da site doğrulaması geçersiz. Çıkış yapıp yeniden gir.';
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return 'Giriş penceresi kapatıldı.';
  if (code === 'auth/popup-blocked') return 'Tarayıcı giriş penceresini engelledi. Bu site için açılır pencereye izin ver.';
  if (code.startsWith('auth/')) return 'Giriş yapılamadı. Yeniden dene.';
  return 'Sayılar alınamadı. Bağlantını kontrol edip yeniden dene.';
}

export function App({ api }: { api: AdminApi }) {
  const [user, setUser] = useState<PanelUser | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(
    () =>
      api.onUser(next => {
        setUser(next);
        setError(null);
      }),
    [api],
  );

  if (user === undefined) return <p className="status">Oturum denetleniyor…</p>;
  if (user) return <Panel api={api} user={user} />;

  return (
    <main className="login">
      <h1>İlaç Hatırlatıcı yönetim paneli</h1>
      <p>Yalnız yetki verilmiş Google hesapları girebilir.</p>
      <button className="primary" onClick={() => api.signIn().catch(e => setError(describeError(e)))}>
        Google ile giriş yap
      </button>
      {error && <p role="alert" className="error">{error}</p>}
    </main>
  );
}

function Panel({ api, user }: { api: AdminApi; user: PanelUser }) {
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);

  const load = useCallback((request: () => Promise<Dashboard>) => {
    setBusy(true);
    setError(null);
    return request()
      .then(setData, e => setError(describeError(e)))
      .finally(() => setBusy(false));
  }, []);

  useEffect(() => {
    void load(api.getStats);
  }, [api, load]);

  const hash = useHashPage();
  const page = PAGES.find(p => p.id === hash) ?? PAGES[0];
  const latest = data?.latest;
  return (
    <div className="desk">
      <aside>
        <p className="brand">İlaç Hatırlatıcı</p>
        <nav aria-label="Sayfalar">
          {PAGES.map(p => (
            <a key={p.id} href={`#${p.id}`} aria-current={p === page ? 'page' : undefined}>{p.title}</a>
          ))}
        </nav>
        <div className="account">
          <p>{user.email}</p>
          <button onClick={() => api.signOut()}>Çıkış yap</button>
        </div>
      </aside>
      <main>
        <header className="page-head">
          <div>
            <h1>{page.title}</h1>
            {latest && <p className="soft">Son güncelleme: {formatMoment(latest.generatedAt)}</p>}
          </div>
          <button onClick={() => load(api.refreshStats)} disabled={busy}>
            {busy ? 'Yükleniyor…' : 'Şimdi yenile'}
          </button>
        </header>
        {error && <p role="alert" className="error">{error}</p>}
        {latest && <page.View latest={latest} history={data.history} />}
        {data && !latest && <p className="status">Henüz özet yok. İlkini oluşturmak için “Şimdi yenile”ye bas.</p>}
      </main>
    </div>
  );
}
