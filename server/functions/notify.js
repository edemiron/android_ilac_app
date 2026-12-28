/**
 * Bildirim gönderiminin TEK KAPISI — yetki denetimli, token tabanlı.
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * ⚠️ v1.8.5 — FCM TOPIC YAYINI BİR VERİ SIZINTISIYDI
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Dört Firestore tetikleyicisi de bildirimleri **FCM topic**'ine yayınlıyordu:
 *
 *     admin.messaging().send({ topic: `patient_${userId}`, ... })
 *     admin.messaging().send({ topic: `user_${userId}`, ... })
 *
 * FCM topic aboneliği **istemci tarafındadır ve kimlik doğrulaması
 * gerektirmez.** Herhangi bir uygulama örneği (yeniden paketlenmiş bir APK,
 * ya da yalnızca `pId` değerini değiştiren aynı uygulama) şunu çağırabilir:
 *
 *     messaging().subscribeToTopic('patient_<baskasinin_uid>')
 *
 * ve o andan itibaren o hastanın bildirimlerini alır. Sunucu tarafında
 * "bu kişi gerçekten bu hastanın bakıcısı mı" diye SORAN HİÇBİR YER YOKTU.
 * İstemcideki `subscribeToPatientTopics` de istemcinin verdiği hasta
 * kimliğine körlemesine abone oluyordu.
 *
 * Sızan veri, uid'i bilen herkese:
 *   - hasta adı, ilaç adı, doz saati, alındı/atlandı durumu (sağlık verisi)
 *   - **SOS olayında ayrıca `patientPhone` ve `mapsUrl`** — yani hastanın
 *     telefon numarası ve KONUMU.
 *
 * Bu, v1.7.4'te kapatılan `health` fonksiyonuyla aynı sınıf: erişim
 * kontrolünün hiç bulunmadığı bir kanal.
 *
 * Üstelik `onMedicineLogCreated`'in kendi yorumu şöyle diyordu:
 * *"Hem Topic hem Direct Token ile ÇİFT HAT üzerinden garanti iletim."*
 * Kodda token hattı **hiç yoktu**. `onRemoteReminderCreated` ise token'ı
 * OKUYUP kullanmıyordu (`const token = ...` sonra topic'e gönderiyordu) —
 * güvenli yol yazılmış ama bağlanmamıştı.
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * ARTIK NASIL
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Yetkinin TEK KAYNAĞI `caregiverRelationships` — Firestore kurallarının da
 * kullandığı kaynak (v1.7.4). Bir bakıcı bildirim alır ancak ve ancak:
 *   - `patientId` eşleşiyorsa,
 *   - `status === 'active'` ise (yetkisi kaldırılan bakıcı almaz),
 *   - ilgili izin bayrağı açıksa (`canReceiveAlerts`) (SOS hariç: SOS bayraktan
 *     bağımsız, tüm AKTİF bakıcılara gider — bkz. `getAuthorizedCaregiverTokens`),
 *   - ve kayıtlı bir `caregiverFcmToken`'ı varsa.
 *
 * Gönderim `sendEachForMulticast` ile token'lara yapılıyor. Geçersiz
 * token'lar (uygulama silinmiş, token dönmüş) yanıtta işaretlenip
 * temizleniyor; aksi halde her bildirimde aynı ölü token'lara gönderim
 * denenir ve hata sayacı büyür.
 */

const admin = require('firebase-admin');

/** Bir seferde en fazla kaç token'a gönderilir (FCM sınırı 500). */
const MULTICAST_BATCH = 500;

/** Geçersiz token hataları — bu kodlarda token silinir. */
const DEAD_TOKEN_ERRORS = new Set([
  'messaging/registration-token-not-registered',
  'messaging/invalid-registration-token',
  'messaging/invalid-argument',
]);

/**
 * İlişki dokümanından `canReceiveAlerts` iznini çözer.
 *
 * İki şema var (Y4): hasta arayüzü ÜST DÜZEY `canReceiveAlerts` yazar,
 * sunucudaki davet kabulü iç içe `permissions.canReceiveAlerts` taşır. Üst
 * düzey boolean varsa o (hastanın son tercihi), yoksa iç içe değer. İkisi de
 * yoksa `false`: doz bildirimi yolu fail-closed. (SOS bu bayrağa bakmaz:
 * `requireAlertsPermission: false` ile çağrılır.)
 */
function resolveCanReceiveAlerts(data) {
  if (!data || typeof data !== 'object') return false;
  if (typeof data.canReceiveAlerts === 'boolean') return data.canReceiveAlerts;
  const nested = data.permissions && data.permissions.canReceiveAlerts;
  return nested === true;
}

/**
 * `{patientId}__{caregiverId}` ilişkisi GERÇEKTEN var mı, aktif mi ve bu
 * bakıcı bildirim almaya yetkili mi? (Admin SDK ile, kuralları atlayarak.)
 *
 * `onCaregiverAlertCreated` tetikleyicisi için: alert dokümanı bakıcının
 * KENDİ alt koleksiyonuna yazılır ve içindeki `patientId` yazanın beyanıdır —
 * ilişki doğrulanmadan push göndermek, ilişkisiz birinin bir kullanıcının
 * cihazına sirenli sahte SOS göndermesi demekti (Y3/Y2). Eksik/biçimsiz
 * girdi ve her tür okuma hatası `false` (fail-closed) — hata çağırana
 * fırlar, tetikleyici zaten try/catch içinde ve push GÖNDERMEZ.
 *
 * @param {object} [options]
 * @param {boolean} [options.requireAlertsPermission=true]
 *   `canReceiveAlerts` bayrağı zorunlu mu. SOS için `false` geçilir (ÜRÜN
 *   KARARI 2026-12-20: SOS bayraktan bağımsız). İlişkinin varlığı, kimlik
 *   eşleşmesi, `status === 'active'` ve self-check her durumda zorunlu kalır.
 * @returns {Promise<boolean>}
 */
async function isActiveAlertRecipient(db, patientId, caregiverId, options = {}) {
  const { requireAlertsPermission = true } = options;
  if (typeof patientId !== 'string' || !patientId) return false;
  if (typeof caregiverId !== 'string' || !caregiverId) return false;
  if (patientId === caregiverId) return false; // kendi kendinin bakıcısı olamaz

  const snap = await db
    .collection('caregiverRelationships')
    .doc(`${patientId}__${caregiverId}`)
    .get();
  if (!snap.exists) return false;

  const data = snap.data() || {};
  return (
    data.patientId === patientId &&
    data.caregiverId === caregiverId &&
    data.status === 'active' &&
    (requireAlertsPermission ? resolveCanReceiveAlerts(data) : true)
  );
}

/**
 * Bir hastanın bildirim almaya YETKİLİ bakıcılarının token'larını toplar.
 *
 * @param {import('firebase-admin').firestore.Firestore} db
 * @param {string} patientId
 * @param {object} [options]
 * @param {boolean} [options.requireAlertsPermission=true]
 *   `canReceiveAlerts` bayrağı zorunlu mu. ÜRÜN KARARI 2026-12-20: SOS
 *   bayraktan bağımsız; tüm AKTİF bakıcılara gider. Bayrak yalnız doz
 *   uyarıları içindir. SOS için `requireAlertsPermission: false` geçilir.
 *   Varsayılan `true` kalır (doz yolu fail-closed).
 * @returns {Promise<{ tokens: string[], relationshipRefs: Map<string, string[]> }>}
 *   `relationshipRefs`: token -> onu taşıyan ilişki dokümanı kimlikleri
 *   (ölü token temizliği için).
 */
async function getAuthorizedCaregiverTokens(db, patientId, options = {}) {
  const { requireAlertsPermission = true } = options;

  const snapshot = await db
    .collection('caregiverRelationships')
    .where('patientId', '==', patientId)
    .where('status', '==', 'active')
    .get();

  const tokens = [];
  const relationshipRefs = new Map();

  for (const doc of snapshot.docs) {
    const data = doc.data();

    // ÜRÜN KARARI 2026-12-20: SOS bayraktan bagimsiz; tum AKTIF bakicilara
    // gider (sorgu zaten status == 'active' ile sinirli). `canReceiveAlerts`
    // yalniz doz uyarilari icin: SOS cagrisi `requireAlertsPermission: false`
    // gecer, varsayilan (true) doz yolunda fail-closed kalir. SOS'u bir
    // bakiciya kapatmanin tek yolu iliskiyi duraklatmak/kaldirmaktir.
    if (requireAlertsPermission && !resolveCanReceiveAlerts(data)) continue;

    const token = data.caregiverFcmToken;
    if (typeof token !== 'string' || !token) continue;

    tokens.push(token);
    const existing = relationshipRefs.get(token) || [];
    existing.push(doc.id);
    relationshipRefs.set(token, existing);
  }

  // Ayni bakici iki cihazdan ayni token'i tasiyamaz ama savunma amacli
  // tekilleştiriyoruz: mukerrer token FCM'de mukerrer bildirim demek.
  return { tokens: [...new Set(tokens)], relationshipRefs };
}

/**
 * Bir hastanın (kullanıcının) KENDİ cihaz token'ını döndürür.
 *
 * `users/{uid}` dokümanındaki üç olası alan sırayla denenir; bu alan
 * çeşitliliği mevcut kodun mirası, tek alana indirmek ayrı bir iş.
 */
async function getPatientToken(db, userId) {
  const doc = await db.collection('users').doc(userId).get();
  if (!doc.exists) return null;

  const data = doc.data() || {};
  const token = data.pushToken || data.caregiverFcmToken || data.fcmToken;

  return typeof token === 'string' && token ? token : null;
}

/**
 * Bir hastanın SUNUCUDA doğrulanmış kimlik bilgisi (ad + telefon).
 *
 * `onCaregiverAlertCreated`: alert dokümanı bakıcının KENDİ alt koleksiyonuna
 * yazılır; içindeki `patientName`/`patientPhone` yazanın BEYANIDIR. `patientId`yi
 * doğru yazan ama başka bir ad/telefon beyan eden hasta, bakıcıya yanıltıcı
 * (başka biri gibi görünen) sirenli SOS gönderebilirdi. Bu yüzden ad ve
 * telefon sunucu kaynaklarından okunur; beyan edilen YOK SAYILIR.
 *
 * Ad öncelik sırası: Firebase Auth profili (`admin.auth().getUser`) →
 * `users/{patientId}.displayName` → `.name` → 'Hastanız'. Auth birinci
 * sıradadır çünkü e-posta kaydı / Google girişi adı YALNIZ Auth profiline
 * yazar; `users` dokümanındaki `displayName` ancak profil ekranından ad
 * güncellenince oluşur. Yalnız dokümana bakmak bu kullanıcılarda SOS
 * başlığından "kim" bilgisini siliyordu. Telefon `users` dokümanından gelir.
 *
 * Kimlik SOS'un kritik yoludur ama SOS'u düşürmemelidir: her okuma kendi
 * try/catch'inde; hata olursa o kaynak atlanır, push varsayılanlarla gider.
 *
 * @param {object} [auth] Test enjeksiyonu; varsayılan `admin.auth()`.
 * @returns {Promise<{ patientName: string, patientPhone: string }>}
 */
async function getPatientIdentity(db, patientId, auth) {
  const text = value => (typeof value === 'string' ? value.trim() : '');

  let authName = '';
  try {
    const record = await (auth || admin.auth()).getUser(patientId);
    authName = text(record && record.displayName);
  } catch (error) {
    console.warn(`[notify] Auth profili okunamadi, users dokumani denenecek: ${error && error.code}`);
  }

  let data = {};
  try {
    const snap = await db.collection('users').doc(patientId).get();
    data = (snap.exists && snap.data()) || {};
  } catch (error) {
    console.warn(`[notify] users dokumani okunamadi, varsayilan kimlik: ${error && error.code}`);
  }

  return {
    patientName: authName || text(data.displayName) || text(data.name) || 'Hastanız',
    patientPhone: text(data.phoneNumber),
  };
}

const ALERT_NOTE_MAX_LENGTH = 200;

/**
 * Hastanın serbest metin SOS notunu push gövdesi için temizler. Not, bakıcının
 * kilit ekranında sirenli bildirim olarak görünür; oltalama bağlantısı,
 * çok satırlı/yanıltıcı metin ya da devasa gövde gitmesin diye: satır başı ve
 * kontrol karakterleri boşluğa çevrilir, URL'ler kaldırılır, boşluklar
 * sıkıştırılır, uzunluk sınırlanır.
 *
 * @returns {string} Temizlenmiş not; dizge değilse ya da boşsa ''.
 */
function sanitizeAlertNote(value) {
  if (typeof value !== 'string') return '';
  const cleaned = value
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, ' ')
    .replace(/(?:https?:\/\/|ftp:\/\/|www\.)\S*/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleaned.length <= ALERT_NOTE_MAX_LENGTH) return cleaned;
  return `${cleaned.slice(0, ALERT_NOTE_MAX_LENGTH - 1).trimEnd()}…`;
}

/**
 * Konumdan Google Maps bağlantısı üretir. İstemcinin gönderdiği `mapsUrl`
 * dizgesine GÜVENİLMEZ (keyfi bağlantı = oltalama); yalnızca geçerli aralıkta
 * sayısal enlem/boylam kabul edilir ve bağlantı sunucuda kurulur.
 */
function buildMapsUrl(location) {
  const lat = location && location.latitude;
  const lng = location && location.longitude;
  const valid =
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180;
  return valid ? `https://maps.google.com/?q=${lat},${lng}` : '';
}

/** Bakıcı hastanın programını görebilir mi — `firestore.rules` `caregiverHasPermission` ile aynı. */
function resolveCanViewSchedule(data) {
  const nested = data.permissions && data.permissions.canViewSchedule;
  return (data.canViewSchedule ?? nested ?? true) === true;
}

/**
 * İlişkideki bakıcı cihazının token'ı, cihaz "program değişti" sessiz push'unu tanıyorsa;
 * yoksa `null`. Tanımayan eski sürümler onu boş metinli bildirim olarak gösterir. Tanıyan
 * sürüm token'ını `users/{bakıcı}.scheduleSyncToken` alanına da yazar; ikisi aynı olmalı.
 */
async function resolveScheduleSyncToken(db, { caregiverId, caregiverFcmToken: token }) {
  if (!token || !caregiverId) return null;
  const caregiver = await db.collection('users').doc(caregiverId).get();
  return caregiver.exists && caregiver.data().scheduleSyncToken === token ? token : null;
}

/**
 * "Program değişti" sessiz push'unun gideceği cihazlar. `canReceiveAlerts` ARANMAZ: mesaj
 * uyarı değildir, o bakıcının telefonunda da kurulu doz bildirimi vardır.
 *
 * @returns {Promise<{ tokens: string[], relationshipRefs: Map<string, string[]> }>}
 */
async function getScheduleSyncTokens(db, patientId) {
  const snapshot = await db
    .collection('caregiverRelationships')
    .where('patientId', '==', patientId)
    .where('status', '==', 'active')
    .get();

  const relationshipRefs = new Map();
  await Promise.all(
    snapshot.docs.map(async (doc) => {
      if (!resolveCanViewSchedule(doc.data())) return;
      const token = await resolveScheduleSyncToken(db, doc.data());
      if (!token) return;

      relationshipRefs.set(token, [...(relationshipRefs.get(token) || []), doc.id]);
    })
  );
  return { tokens: [...relationshipRefs.keys()], relationshipRefs };
}

/**
 * Token listesine gönderir; geçersiz token'ları temizler.
 *
 * @returns {Promise<{ sent: number, failed: number, pruned: number }>}
 */
async function sendToTokens(db, tokens, message, context = {}) {
  if (!tokens.length) {
    console.log(`[notify] ${context.label || 'gonderim'}: yetkili token YOK, atlandi`);
    return { sent: 0, failed: 0, pruned: 0 };
  }

  let sent = 0;
  let failed = 0;
  const deadTokens = [];

  for (let i = 0; i < tokens.length; i += MULTICAST_BATCH) {
    const batch = tokens.slice(i, i + MULTICAST_BATCH);

    const response = await admin.messaging().sendEachForMulticast({
      ...message,
      tokens: batch,
    });

    sent += response.successCount;
    failed += response.failureCount;

    response.responses.forEach((result, index) => {
      if (result.success) return;
      const code = result.error && result.error.code;
      console.warn(`[notify] ${context.label || 'gonderim'} basarisiz: ${code}`);
      if (DEAD_TOKEN_ERRORS.has(code)) {
        deadTokens.push(batch[index]);
      }
    });
  }

  let pruned = 0;
  if (deadTokens.length && context.relationshipRefs) {
    pruned = await pruneDeadCaregiverTokens(db, deadTokens, context.relationshipRefs);
  }

  console.log(
    `[notify] ${context.label || 'gonderim'}: ${sent} basarili, ${failed} basarisiz, ${pruned} olu token temizlendi`
  );

  return { sent, failed, pruned };
}

/**
 * Geçersiz token'ları taşıyan ilişki dokümanlarından token alanını siler.
 *
 * Temizlemezsek her bildirimde aynı ölü token'lara gönderim denenir; hata
 * sayacı büyür ve gerçek hataları gölgeler.
 */
async function pruneDeadCaregiverTokens(db, deadTokens, relationshipRefs) {
  const docIds = new Set();
  for (const token of deadTokens) {
    for (const id of relationshipRefs.get(token) || []) docIds.add(id);
  }

  if (!docIds.size) return 0;

  const batch = db.batch();
  for (const id of docIds) {
    batch.update(db.collection('caregiverRelationships').doc(id), {
      caregiverFcmToken: admin.firestore.FieldValue.delete(),
    });
  }

  try {
    await batch.commit();
    return docIds.size;
  } catch (error) {
    console.error('[notify] Olu token temizligi basarisiz', error);
    return 0;
  }
}

/**
 * Uygulamanın kurduğu bildirim kanalları; tek kaynak
 * mobile/src/utils/notifications/channels.ts, ayrışırsa `notifications.channelIds.test.ts`
 * kırılır. Olmayan kanala giden push varsayılan ilaç kanalına düşer: SOS, siren yerine
 * hatırlatma sesiyle çalar.
 */
const NOTIFICATION_CHANNELS = {
  SOS: 'emergency-sos-r1',
  CAREGIVER_ALERT: 'caregiver-live-alerts-r1',
  PATIENT_REMINDER: 'patient-remote-reminders-r1',
};

/** FCM `data` kimlik/zaman alanları için üst sınır (hasta yazımı alan; şişirilemez). */
const DOSE_FIELD_MAX_LENGTH = 128;

/**
 * Bakıcı bildirimindeki "Hasta Aldı" eyleminin doz kaydını DOĞRU hastaya, doza ve
 * güne yazabilmesi için `medicineLogs` kaydından türetilen FCM `data` alanları.
 *
 *   - `doseTime`       → kaydın `scheduledTime` değeri (günlü yerel metin
 *                        `yyyy-MM-ddTHH:mm:00`; eski kayıtlarda yalnız `HH:mm` olabilir,
 *                        olduğu gibi aktarılır, mobil işleyici ikisini de çözer).
 *   - `medicineId`     → ilaç kimliği (yoksa '').
 *   - `reminderTimeId` → hatırlatma kimliği (yoksa ''; eski kayıtlarda yok).
 *
 * FCM `data` değerleri YALNIZ metin olabilir: eksik/geçersiz alan '' olur, `null`/sayı
 * göndermek tüm mesajı reddettirir. Alan eksikliği mobilde çökme değil, eski davranışa
 * (ilaç adı + saat ile eşleme) düşme demektir.
 */
function buildDoseActionData(logData) {
  const pick = (value) =>
    typeof value === 'string' ? value.trim().slice(0, DOSE_FIELD_MAX_LENGTH) : '';
  const log = logData && typeof logData === 'object' ? logData : {};
  return {
    doseTime: pick(log.scheduledTime),
    medicineId: pick(log.medicineId),
    reminderTimeId: pick(log.reminderTimeId),
  };
}

/** Bu süreden eski doz kaydı bakıcıya "az önce aldı" diye bildirilmez. */
const DOSE_ALERT_MAX_AGE_MS = 24 * 60 * 60 * 1000;

/**
 * Hasta bulut eşitlemesi iznini sonradan verince telefonda biriken 30 günlük kayıt topluca
 * yazılır ve her biri `onMedicineLogCreated`'i tetikler; bakıcının telefonu eski dozlar için
 * onlarca kez çalardı. İstemcideki karşılığı: `mobile/src/domain/doseLogFreshness.ts`.
 *
 * Zamanı okunamayan kayıt ESKİ SAYILMAZ: gerçek bir doz uyarısını susturmak daha kötüdür.
 */
function isStaleDoseLog(logData, nowMs = Date.now()) {
  const log = logData && typeof logData === 'object' ? logData : {};
  const value = log.takenAt ?? log.createdAt ?? log.scheduledTime;
  const recordedAt =
    value && typeof value.toMillis === 'function' ? value.toMillis() : Date.parse(value);
  return nowMs - recordedAt > DOSE_ALERT_MAX_AGE_MS;
}

module.exports = {
  MULTICAST_BATCH,
  DOSE_ALERT_MAX_AGE_MS,
  isStaleDoseLog,
  NOTIFICATION_CHANNELS,
  DOSE_FIELD_MAX_LENGTH,
  buildDoseActionData,
  DEAD_TOKEN_ERRORS,
  resolveCanReceiveAlerts,
  resolveCanViewSchedule,
  isActiveAlertRecipient,
  getAuthorizedCaregiverTokens,
  getScheduleSyncTokens,
  resolveScheduleSyncToken,
  getPatientToken,
  getPatientIdentity,
  sanitizeAlertNote,
  buildMapsUrl,
  sendToTokens,
};
