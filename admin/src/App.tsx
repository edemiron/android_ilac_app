import { useCallback, useEffect, useState } from 'react';
import { DashboardView } from './DashboardView';
import { formatMoment } from './format';
import type { AdminApi, Dashboard, PanelUser } from './types';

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

  const latest = data?.latest;
  return (
    <>
      <header className="topbar">
        <div>
          <h1>Yönetim paneli</h1>
          <p>{latest ? `Son güncelleme: ${formatMoment(latest.generatedAt)}` : user.email}</p>
        </div>
        <div className="actions">
          <button onClick={() => load(api.refreshStats)} disabled={busy}>
            {busy ? 'Yükleniyor…' : 'Şimdi yenile'}
          </button>
          <button onClick={() => api.signOut()}>Çıkış yap</button>
        </div>
      </header>
      <main>
        {error && <p role="alert" className="error">{error}</p>}
        {latest && <DashboardView latest={latest} history={data.history} />}
        {data && !latest && <p className="status">Henüz özet yok. İlkini oluşturmak için “Şimdi yenile”ye bas.</p>}
      </main>
    </>
  );
}
