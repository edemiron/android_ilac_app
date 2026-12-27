/**
 * Super admin yetkisi — web panelinin çağırdığı işlevlerin tek kapısı.
 *
 * Karar giriş jetonundaki `admin` alanından DEĞİL, Auth'taki canlı kayıttan
 * verilir: jeton bir saate kadar geçerli kaldığı için, alınmış bir yetki
 * jetonda yaşamaya devam ederdi. Yetki panelden verilemez; yalnız
 * `scripts/adminYetki.js` değiştirir.
 */
const { HttpsError } = require('firebase-functions/v2/https');

const GOOGLE_PROVIDER = 'google.com';

/**
 * Çağıran canlı admin değilse `HttpsError` atar, öyleyse uid'ini döner.
 * Auth'a erişilemezse hata yukarı çıkar; geçiş verilmez.
 */
async function requireAdmin(request, auth) {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Giriş yapmalısınız.');

  const denied = new HttpsError('permission-denied', 'Bu hesabın yönetici yetkisi yok.');
  if (request.auth.token?.firebase?.sign_in_provider !== GOOGLE_PROVIDER) throw denied;

  let user;
  try {
    user = await auth.getUser(request.auth.uid);
  } catch (error) {
    if (error.code === 'auth/user-not-found') throw denied;
    throw error;
  }
  if (user.disabled || !user.emailVerified || user.customClaims?.admin !== true) throw denied;
  return user.uid;
}

/**
 * Yönetici yetkisini verir (`grant: true`) ya da alır.
 * Denetim kaydı değişiklikten ÖNCE yazılır: yazılamazsa yetki değişmez.
 */
async function setAdminClaim({ auth, db }, { email, grant, now = Date.now() }) {
  const user = await auth.getUserByEmail(email);
  if (grant && !(user.emailVerified && user.providerData.some(p => p.providerId === GOOGLE_PROVIDER))) {
    throw new Error('Bu kişi önce panele Google hesabıyla bir kez girmeli.');
  }

  await db.collection('adminAudit').add({
    action: grant ? 'admin-grant' : 'admin-revoke',
    targetUid: user.uid,
    actor: 'server-script',
    at: now,
  });

  const { admin: _previous, ...otherClaims } = user.customClaims || {};
  await auth.setCustomUserClaims(user.uid, grant ? { ...otherClaims, admin: true } : otherClaims);
  if (!grant) await auth.revokeRefreshTokens(user.uid);
  return user.uid;
}

module.exports = { requireAdmin, setAdminClaim };
