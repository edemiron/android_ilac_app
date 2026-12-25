import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import { App } from './App';
import type { AdminApi, Dashboard } from './types';

const signupsByDay = Array.from({ length: 30 }, (_, i) => ({
  day: `2026-12-${String(i + 1).padStart(2, '0')}`,
  count: i === 29 ? 3 : 0,
}));

const dashboard: Dashboard = {
  latest: {
    day: '2026-12-30',
    generatedAt: Date.parse('2026-12-30T10:00:00Z'),
    users: { total: 1234, created: { d1: 3, d7: 8, d30: 21 }, active: { d1: 40, d7: 90, d30: 300 }, signupsByDay },
    activeRelationships: 17,
    sosTotal: 5,
    ai: { calls: 62, users: 9 },
    premium: { connected: false },
  },
  history: [
    { day: '2026-12-29', total: 1231, active: 38, activeRelationships: 16, sosTotal: 5, aiCalls: 58 },
    { day: '2026-12-30', total: 1234, active: 40, activeRelationships: 17, sosTotal: 5, aiCalls: 62 },
  ],
};

function fakeApi(over: Partial<AdminApi> = {}): AdminApi {
  return {
    onUser: listener => {
      listener({ email: 'y@example.com' });
      return () => {};
    },
    signIn: vi.fn(async () => {}),
    signOut: vi.fn(async () => {}),
    getStats: vi.fn(async () => dashboard),
    refreshStats: vi.fn(async () => dashboard),
    ...over,
  };
}

beforeEach(() => {
  window.location.hash = '';
});

test('giriş yapılmamışsa yalnız giriş düğmesi görünür ve istatistik istenmez', () => {
  const api = fakeApi({ onUser: listener => (listener(null), () => {}) });
  render(<App api={api} />);
  fireEvent.click(screen.getByRole('button', { name: 'Google ile giriş yap' }));
  expect(api.signIn).toHaveBeenCalledOnce();
  expect(api.getStats).not.toHaveBeenCalled();
});

test('sayılar Türkçe biçimde gösterilir', async () => {
  render(<App api={fakeApi()} />);
  expect(await screen.findAllByText('1.234')).not.toHaveLength(0);
  expect(screen.getByText('17')).toBeTruthy();
});

test('satın alma bağlı değilken premium için sayı gösterilmez', async () => {
  render(<App api={fakeApi()} />);
  const row = (await screen.findByText('Premium')).closest('tr')!;
  expect(row.textContent).toContain('Satın alma henüz bağlı değil');
  expect(row.textContent).not.toMatch(/\d/);
});

test('yetkisiz hesaba sebep ve çıkış yolu gösterilir', async () => {
  const api = fakeApi({ getStats: async () => { throw Object.assign(new Error('x'), { code: 'functions/permission-denied' }); } });
  render(<App api={api} />);
  expect((await screen.findByRole('alert')).textContent).toContain('yönetici yetkisi yok');
  fireEvent.click(screen.getByRole('button', { name: 'Çıkış yap' }));
  expect(api.signOut).toHaveBeenCalledOnce();
});

test('henüz özet yoksa yenileme ilk özeti oluşturur', async () => {
  const api = fakeApi({ getStats: async () => ({ latest: null, history: [] }) });
  render(<App api={api} />);
  await screen.findByText(/Henüz özet yok/);
  fireEvent.click(screen.getByRole('button', { name: 'Şimdi yenile' }));
  expect(await screen.findAllByText('1.234')).not.toHaveLength(0);
});

test('yenileme başarısız olursa eski sayılar ekranda kalır', async () => {
  const api = fakeApi({ refreshStats: async () => { throw new Error('ağ'); } });
  render(<App api={api} />);
  await screen.findAllByText('1.234');
  fireEvent.click(screen.getByRole('button', { name: 'Şimdi yenile' }));
  expect((await screen.findByRole('alert')).textContent).toContain('alınamadı');
  expect(screen.getAllByText('1.234')).not.toHaveLength(0);
});

test('menüden sayfa değişir ve seçili sayfa işaretlenir', async () => {
  render(<App api={fakeApi()} />);
  await screen.findByRole('heading', { name: 'Özet' });
  fireEvent.click(screen.getByRole('link', { name: 'Yapay zekâ' }));
  expect(await screen.findByRole('heading', { name: 'Yapay zekâ' })).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Yapay zekâ' }).getAttribute('aria-current')).toBe('page');
  expect(screen.getByRole('link', { name: 'Özet' }).getAttribute('aria-current')).toBeNull();
});

test('adresteki sayfa doğrudan açılır, bilinmeyen adres Özet’e düşer', async () => {
  window.location.hash = '#kullanicilar';
  const first = render(<App api={fakeApi()} />);
  expect(await screen.findByRole('heading', { name: 'Kullanıcılar' })).toBeTruthy();
  first.unmount();
  window.location.hash = '#yok';
  render(<App api={fakeApi()} />);
  expect(await screen.findByRole('heading', { name: 'Özet' })).toBeTruthy();
});

test('yedi günlük geçmiş yokken haftalık değişim yerine bunu söyler', async () => {
  render(<App api={fakeApi()} />);
  const row = (await screen.findByText('Bakıcı ilişkisi')).closest('tr')!;
  expect(row.textContent).toContain('Veri birikiyor');
});
