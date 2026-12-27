/**
 * Super admin yetkisini verir ya da alır. Panelde bu işlem bilerek yok.
 *
 *   node scripts/adminYetki.js ver <e-posta> --project <proje-kimliği>
 *   node scripts/adminYetki.js al  <e-posta> --project <proje-kimliği>
 *
 * Kişi önce panele Google ile bir kez girmiş olmalı. Google Cloud kimliği
 * `gcloud auth application-default login` ile alınır; anahtar dosyası kullanma.
 */
const admin = require('firebase-admin');
const { setAdminClaim } = require('../adminAuth');

async function main() {
  const [action, email, flag, projectId] = process.argv.slice(2);
  if (!['ver', 'al'].includes(action) || !email || flag !== '--project' || !projectId) {
    throw new Error('Kullanım: node scripts/adminYetki.js <ver|al> <e-posta> --project <proje-kimliği>');
  }
  // Kişisel Google kimliğiyle Auth API'si kota projesi ister.
  process.env.GOOGLE_CLOUD_QUOTA_PROJECT ||= projectId;
  admin.initializeApp({ projectId });
  await setAdminClaim({ auth: admin.auth(), db: admin.firestore() }, { email, grant: action === 'ver' });
  console.log(action === 'ver' ? 'Yönetici yetkisi verildi.' : 'Yönetici yetkisi alındı, oturumlar kapatıldı.');
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
