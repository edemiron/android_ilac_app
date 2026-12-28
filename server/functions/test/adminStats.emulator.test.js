// Yalnız uydurma hesaplar; geçici yerel Auth + Firestore emülatöründe çalışır.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

const projectId = 'demo-ilac-rules-behaviour';
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, '127.0.0.1:8080');
assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, '127.0.0.1:9099');
assert.equal(process.env.GCLOUD_PROJECT, projectId);

const admin = require('firebase-admin');
const { adminGetStats, adminRefreshStats, writeSnapshot } = require('../adminStats');

let app, db, auth, request;
before(async () => {
  app = admin.initializeApp({ projectId });
  db = admin.firestore();
  auth = admin.auth();
  await auth.createUser({ uid: 'yonetici', email: 'y@example.com', emailVerified: true });
  await auth.setCustomUserClaims('yonetici', { admin: true });
  await auth.createUser({ uid: 'u1', email: 'u1@example.com', password: 'deneme-123' });
  await auth.createUser({ uid: 'u2', email: 'u2@example.com', password: 'deneme-123' });
  request = { data: {}, auth: { uid: 'yonetici', token: { firebase: { sign_in_provider: 'google.com' } } } };
});
after(async () => {
  for (const uid of ['yonetici', 'u1', 'u2']) await auth.deleteUser(uid);
  await app.delete();
});

test('admin olmayan ne okuyabilir ne yenileyebilir', async () => {
  const stranger = { data: {}, auth: { uid: 'u1', token: { firebase: { sign_in_provider: 'google.com' }, admin: true } } };
  await assert.rejects(adminGetStats.run(stranger), { code: 'permission-denied' });
  await assert.rejects(adminRefreshStats.run(stranger), { code: 'permission-denied' });
});

test('özet yokken boş yanıt döner', async () => {
  assert.deepEqual(await adminGetStats.run(request), { latest: null, history: [] });
});

test('özet yalnız toplu sayı içerir ve doğru sayar', async () => {
  const now = Date.now();
  const bucket = Math.floor(now / 86_400_000);
  await db.doc('aiUsage/u1').set({ uid: 'u1', dayBucket: bucket, count: 4 });
  await db.doc('aiUsage/u2').set({ uid: 'u2', dayBucket: bucket - 1, count: 9 });
  await db.doc('caregiverRelationships/r1').set({ status: 'active' });
  await db.doc('caregiverRelationships/r2').set({ status: 'revoked' });
  await db.doc('users/u1/emergencyAlerts/s1').set({ message: 'gizli' });
  await db.doc('users/u2/emergencyAlerts/s2').set({ message: 'gizli' });

  const { latest, history } = await adminRefreshStats.run(request);
  assert.equal(latest.users.total, 2);
  assert.equal(latest.activeRelationships, 1);
  assert.equal(latest.sosTotal, 2);
  assert.deepEqual(latest.ai, { calls: 4, users: 1 });
  assert.deepEqual(latest.premium, { connected: false });
  assert.equal(history.length, 1);
  assert.equal(history[0].activeRelationships, 1);
  assert.doesNotMatch(JSON.stringify({ latest, history }), /example\.com|gizli|"u1"|"u2"|yonetici/);
});

test('bir dakika içindeki ikinci yenileme yeniden saymaz', async () => {
  const first = await adminGetStats.run(request);
  const again = await adminRefreshStats.run(request);
  assert.equal(again.latest.generatedAt, first.latest.generatedAt);
});

test('geçmiş eskiden yeniye sıralanır, son özet en yenisidir', async () => {
  const yesterday = Date.now() - 86_400_000;
  await writeSnapshot({ db, auth }, yesterday);
  const { latest, history } = await adminGetStats.run(request);
  assert.equal(history.length, 2);
  assert.ok(history[0].day < history[1].day);
  assert.equal(latest.day, history[1].day);
});
