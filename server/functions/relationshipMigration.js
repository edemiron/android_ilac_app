/**
 * Eski rastgele kimlikli bakıcı ilişkilerini `{patientId}__{caregiverId}`
 * kimliğine taşır — SUNUCU tarafı (Admin SDK).
 *
 * ── Neden sunucuda ────────────────────────────────────────────────────────
 * Taşıma eskiden istemcideydi (`caregiverService.migrateCaregiverRelationshipIds`):
 * hasta kendi uid'siyle yeni kimlikli doküman yazıyordu. Bunun için
 * `firestore.rules`'taki ilişki `create` kuralının "hasta `patientId ==
 * auth.uid` ile yazabilir" dalı açık tutuluyordu — ve aynı dal, hastanın
 * seçtiği HERHANGİ bir kullanıcıyı `caregiverId` yazarak kendi "bakıcısı"
 * yapmasına (sonra o kullanıcının caregiverAlerts kutusuna sahte SOS
 * yazmasına) izin veriyordu. Dal kapatıldı; taşıma Admin SDK'ya (kuralları
 * atlar) alındı. Taşıyan taraf yalnızca MEVCUT bir dokümanı kopyalar —
 * yeni yetki üretmez.
 *
 * ── Köken kontrolü ────────────────────────────────────────────────────────
 * Eski kural açığı döneminde hasta, `patientId == kendi uid'i` ile istediği
 * kullanıcıyı `caregiverId` yazıp rastgele kimlikli sahte ilişki üretebiliyordu.
 * Taşıma bu dokümanı kurallı kimliğe KOPYALAYIP gerçek ilişkiye çevirmemeli.
 * Bu yüzden yalnızca köken kanıtı olan dokümanlar taşınır: `inviteCode`
 * taşıyan ve o davetin (caregiverInvites/{inviteCode}) aynı hasta için, aynı
 * bakıcı tarafından KABUL EDİLDİĞİ (`status == 'accepted'`, `caregiverId`
 * eşleşiyor) doğrulananlar. Diğerleri taşınmaz, silinmez; `skipped` olarak
 * sayılır ve loga düşer (operatör inceler).
 *
 * Saf mantık, firebase-functions'a bağımlı değil: `db` parametre olarak
 * gelir (mobil jest paketinden sahte db ile test edilebilir).
 */

const COLLECTION = 'caregiverRelationships';
const INVITES = 'caregiverInvites';

/**
 * @param {import('firebase-admin').firestore.Firestore} db
 * @param {string} patientId  Çağıranın uid'i (request.auth.uid)
 * @returns {Promise<{ migrated: number, failed: number, skipped: number }>}
 */
async function migrateRelationshipsForPatient(db, patientId) {
  const result = { migrated: 0, failed: 0, skipped: 0 };
  if (typeof patientId !== 'string' || !patientId) return result;

  const snapshot = await db.collection(COLLECTION).where('patientId', '==', patientId).get();

  for (const docSnap of snapshot.docs) {
    const data = docSnap.data() || {};
    const caregiverId = data.caregiverId;

    // Kendine ilişki yok sayılır; kimliği eksik doküman taşınamaz.
    if (typeof caregiverId !== 'string' || !caregiverId || caregiverId === patientId) continue;

    const canonicalId = `${patientId}__${caregiverId}`;
    if (docSnap.id === canonicalId) continue; // zaten taşınmış

    const canonicalRef = db.collection(COLLECTION).doc(canonicalId);
    const inviteCode = data.inviteCode;
    const inviteRef =
      typeof inviteCode === 'string' && inviteCode ? db.collection(INVITES).doc(inviteCode) : null;

    try {
      const outcome = await db.runTransaction(async tx => {
        // Köken kanıtı: davet VAR, aynı hasta için ve bu bakıcı tarafından
        // KABUL EDİLMİŞ olmalı. Yoksa doküman sahte ilişki olabilir.
        const inviteSnap = inviteRef ? await tx.get(inviteRef) : null;
        const invite = inviteSnap && inviteSnap.exists ? inviteSnap.data() || {} : null;
        const proven =
          invite !== null &&
          invite.patientId === patientId &&
          invite.caregiverId === caregiverId &&
          invite.status === 'accepted';
        if (!proven) return 'skipped';

        const existing = await tx.get(canonicalRef);
        // Aynı çift için kurallı kimlikli doküman zaten varsa (ör. davet
        // kabulüyle kuruldu) o DAHA GÜNCEL kabul edilir; eski kopya üzerine
        // YAZILMAZ, yalnızca silinir.
        if (!existing.exists) {
          tx.set(canonicalRef, {
            ...data,
            id: canonicalId,
            updatedAt: new Date().toISOString(),
          });
        }
        // Yeni doküman AYNI transaction'da yazılır, eskisi sonra silinir:
        // kesintide erişim kaybı değil en fazla yinelenen kayıt kalır.
        tx.delete(docSnap.ref);
        return 'migrated';
      });
      if (outcome === 'skipped') {
        result.skipped += 1;
        console.warn(
          `[migrateRelationshipsForPatient] koken kaniti yok, tasinmadi oldId=${docSnap.id} canonicalId=${canonicalId}`
        );
      } else {
        result.migrated += 1;
      }
    } catch (error) {
      result.failed += 1;
      console.warn(
        `[migrateRelationshipsForPatient] tasinamadi oldId=${docSnap.id} canonicalId=${canonicalId}:`,
        error && error.message
      );
    }
  }

  return result;
}

module.exports = { migrateRelationshipsForPatient };
