// Özetin sayım kuralları (saf mantık; emülatör gerekmez).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { summarizeUsers, dayKey } = require('../adminStats');

const NOW = Date.parse('2026-12-25T12:00:00Z');
const daysAgo = n => new Date(NOW - n * 86_400_000).toUTCString();
const user = (created, active, extra = {}) => ({
  providerData: [{ providerId: 'password' }],
  metadata: { creationTime: daysAgo(created), lastSignInTime: daysAgo(created), lastRefreshTime: active === null ? null : daysAgo(active) },
  ...extra,
});

test('toplam, yeni ve aktif kullanıcı ayrı pencerelerde sayılır', () => {
  const s = summarizeUsers([user(0.5, 0.1), user(5, 3), user(20, 15), user(400, 200)], NOW);
  assert.equal(s.total, 4);
  assert.deepEqual(s.created, { d1: 1, d7: 2, d30: 3 });
  assert.deepEqual(s.active, { d1: 1, d7: 2, d30: 3 });
});

test('admin ve anonim hesaplar sayılmaz', () => {
  const s = summarizeUsers([user(1, 1), user(1, 1, { customClaims: { admin: true } }), user(1, 1, { providerData: [] })], NOW);
  assert.equal(s.total, 1);
});

test('oturum yenileme bilgisi yoksa son giriş kullanılır', () => {
  assert.equal(summarizeUsers([user(3, null)], NOW).active.d7, 1);
});

test('günlük kayıtlar 30 günü boş günlerle birlikte, eskiden yeniye verir', () => {
  const s = summarizeUsers([user(0, 0), user(0, 0), user(2, 0), user(45, 0)], NOW);
  assert.equal(s.signupsByDay.length, 30);
  assert.deepEqual(s.signupsByDay.at(-1), { day: '2026-12-25', count: 2 });
  assert.deepEqual(s.signupsByDay.at(-2), { day: '2026-12-24', count: 0 });
  assert.deepEqual(s.signupsByDay.at(-3), { day: '2026-12-23', count: 1 });
  assert.equal(s.signupsByDay.reduce((a, d) => a + d.count, 0), 3);
});

test('gün anahtarı UTC gününü verir', () => {
  assert.equal(dayKey(Date.parse('2026-12-24T23:59:59Z')), '2026-12-24');
});
