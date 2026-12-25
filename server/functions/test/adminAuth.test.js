// Admin yetkisi: karar giriş jetonundan değil, Auth'taki CANLI kayıttan verilir.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { requireAdmin, setAdminClaim } = require('../adminAuth');

const adminUser = { uid: 'a1', emailVerified: true, disabled: false, customClaims: { admin: true } };
const authWith = user => ({
  getUser: async () => {
    if (!user) throw Object.assign(new Error('yok'), { code: 'auth/user-not-found' });
    return user;
  },
});
const requestWith = (provider = 'google.com', token = {}) => ({
  auth: { uid: 'a1', token: { firebase: { sign_in_provider: provider }, ...token } },
});

test('Google ile girmiş canlı admin geçer', async () => {
  assert.equal(await requireAdmin(requestWith(), authWith(adminUser)), 'a1');
});

test('girişsiz istek reddedilir', async () => {
  await assert.rejects(requireAdmin({}, authWith(adminUser)), { code: 'unauthenticated' });
});

const denied = [
  ['jetonda admin yazsa da canlı yetkisi alınmış kişi', requestWith('google.com', { admin: true }), { ...adminUser, customClaims: {} }],
  ['yetki değeri true olmayan', requestWith(), { ...adminUser, customClaims: { admin: 'true' } }],
  ['askıya alınmış hesap', requestWith(), { ...adminUser, disabled: true }],
  ['e-postası doğrulanmamış hesap', requestWith(), { ...adminUser, emailVerified: false }],
  ['şifreyle girmiş admin', requestWith('password'), adminUser],
  ['silinmiş hesap', requestWith(), null],
];
for (const [name, request, user] of denied) {
  test(`${name} reddedilir`, async () => {
    await assert.rejects(requireAdmin(request, authWith(user)), { code: 'permission-denied' });
  });
}

test('Auth erişilemezse hata yetki reddi gibi gösterilmez, geçiş de verilmez', async () => {
  const auth = { getUser: async () => { throw new Error('ağ'); } };
  await assert.rejects(requireAdmin(requestWith(), auth), /ağ/);
});

function fakes({ user, auditFails = false }) {
  const calls = [];
  return {
    calls,
    auth: {
      getUserByEmail: async () => user,
      setCustomUserClaims: async (uid, claims) => calls.push(['claims', uid, claims]),
      revokeRefreshTokens: async uid => calls.push(['revoke', uid]),
    },
    db: {
      collection: name => ({
        add: async data => {
          if (auditFails) throw new Error('kayıt yazılamadı');
          calls.push(['audit', name, data]);
        },
      }),
    },
  };
}
const googleUser = {
  uid: 'u1', email: 'x@example.com', emailVerified: true,
  providerData: [{ providerId: 'google.com' }], customClaims: { other: 1 },
};

test('yetki verirken denetim kaydı önce yazılır, diğer yetkiler korunur', async () => {
  const f = fakes({ user: googleUser });
  await setAdminClaim(f, { email: 'x@example.com', grant: true, now: 5 });
  assert.deepEqual(f.calls, [
    ['audit', 'adminAudit', { action: 'admin-grant', targetUid: 'u1', actor: 'server-script', at: 5 }],
    ['claims', 'u1', { other: 1, admin: true }],
  ]);
});

test('yetki alınırken oturumlar da iptal edilir', async () => {
  const f = fakes({ user: { ...googleUser, customClaims: { other: 1, admin: true } } });
  await setAdminClaim(f, { email: 'x@example.com', grant: false, now: 5 });
  assert.deepEqual(f.calls.slice(1), [['claims', 'u1', { other: 1 }], ['revoke', 'u1']]);
  assert.equal(f.calls[0][2].action, 'admin-revoke');
});

test('denetim kaydı yazılamazsa yetki değişmez', async () => {
  const f = fakes({ user: googleUser, auditFails: true });
  await assert.rejects(setAdminClaim(f, { email: 'x@example.com', grant: true }), /yazılamadı/);
  assert.deepEqual(f.calls, []);
});

test('Google hesabı bağlı olmayan kişiye yetki verilmez', async () => {
  const f = fakes({ user: { ...googleUser, providerData: [{ providerId: 'password' }] } });
  await assert.rejects(setAdminClaim(f, { email: 'x@example.com', grant: true }), /Google/);
  assert.deepEqual(f.calls, []);
});
