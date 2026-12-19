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
 * Bu yüzden yalnızca köken kanıtı olan dokümanlar taşınır. Kanıt, ilişki
 * dokümanının değil ÇİFTİN (hasta, bakıcı) KABUL EDİLMİŞ bir davetidir:
 *   1. `inviteCode` taşıyorsa caregiverInvites/{inviteCode} aynı hasta için,
 *      aynı bakıcı tarafından kabul edilmiş (`status == 'accepted'`) olmalı.
 *   2. YEDEK: gerçek ESKİ istemci (v1.7.4 ve öncesi, rastgele `generateId()`
 *      kimlikli) ilişki dokümanına `inviteCode` YAZMIYORDU (alan v1.7.5'te,
 *      a7d703d, kural gereği eklendi). Eski kabul akışı daveti best-effort
 *      `status: 'accepted'` + `caregiverId` ile güncelliyordu; bu yüzden
 *      inviteCode yoksa (veya o davet kanıtlamıyorsa) caregiverInvites'ta
 *      `patientId == P && caregiverId == X && status == 'accepted'` sorgusu
 *      kanıt sayılır.
 * ⚠️ Bu kanıtın güvenilirliği `firestore.rules`'a BAĞLIDIR: davetin
 * `accepted` + `caregiverId` hâli yalnızca bakıcının kendi kabulüyle (kural:
 * `caregiverId == auth.uid`) ya da sunucuyla yazılabilmeli; hasta ne böyle bir
 * davet oluşturabilmeli (`create` yalnız `pending`) ne de kendi davetini
 * `accepted`a / başka `caregiverId`ye çevirebilmeli, ne de eski ilişki
 * dokümanında `caregiverId`yi değiştirebilmeli. Bu kısıtlar kurallara
 * eklendi (davranışsal emülatör testleriyle kanıtlı). KALAN SINIR: kısıtlardan
 * ÖNCE hastanın yazmış olabileceği sahte davetler veride durur ve bu kontrol
 * onları gerçek kabulden ayıramaz (davette "kabulü yazan" alanı yok) →
 * operatör denetimi gerekir (docs/archive kaydına bakın).
 * İKİSİ DE yoksa doküman taşınmaz, silinmez; `skipped` sayılır ve loga düşer
 * (operatör inceler). Kurallı kimlikli doküman ZATEN varsa kanıt aranmaz:
 * eski kopya yalnızca silinir (yetki üretmez, idempotent).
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
        const existing = await tx.get(canonicalRef);
        // Aynı çift için kurallı kimlikli doküman zaten varsa (ör. davet
        // kabulüyle kuruldu) o DAHA GÜNCEL kabul edilir: kanıt aranmaz, eski
        // kopya üzerine YAZILMAZ, yalnızca silinir (yetki üretmiyor).
        if (existing.exists) {
          tx.delete(docSnap.ref);
          return 'migrated';
        }

        // Köken kanıtı (dosya başı): önce inviteCode'lu davet, yoksa çift için
        // kabul edilmiş herhangi bir davet. Yoksa doküman sahte ilişki olabilir.
        let proven = false;
        if (inviteRef) {
          const inviteSnap = await tx.get(inviteRef);
          const invite = inviteSnap && inviteSnap.exists ? inviteSnap.data() || {} : null;
          proven =
            invite !== null &&
            invite.patientId === patientId &&
            invite.caregiverId === caregiverId &&
            invite.status === 'accepted';
        }
        if (!proven) {
          const accepted = await tx.get(
            db
              .collection(INVITES)
              .where('patientId', '==', patientId)
              .where('caregiverId', '==', caregiverId)
              .where('status', '==', 'accepted')
              .limit(1)
          );
          proven = !accepted.empty;
        }
        if (!proven) return 'skipped';

        // Yeni doküman AYNI transaction'da yazılır, eskisi sonra silinir:
        // kesintide erişim kaybı değil en fazla yinelenen kayıt kalır.
        tx.set(canonicalRef, {
          ...data,
          id: canonicalId,
          updatedAt: new Date().toISOString(),
        });
        tx.delete(docSnap.ref);
        return 'migrated';
      });
      if (outcome === 'skipped') {
        result.skipped += 1;
        console.warn(
          `[migrateRelationshipsForPatient] koken kaniti yok, tasinmadi oldId=${docSnap.id} canonicalId=${canonicalId} inviteCode=${inviteRef ? 'var' : 'yok'}`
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

  // Operatör raporu: taşınamayan bir meşru bakıcı olabilir (kanıtı eksik eski
  // davet) — sessiz kalmasın; hasta başına tek özet satırı.
  if (result.skipped > 0) {
    console.warn(
      `[migrateRelationshipsForPatient] OPERATOR: patientId=${patientId} ${result.skipped} iliski koken kaniti olmadigi icin tasinmadi (migrated=${result.migrated} failed=${result.failed}); bakici erisimi icin elle incelenmeli`
    );
  }

  return result;
}

module.exports = { migrateRelationshipsForPatient };
