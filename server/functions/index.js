/**
 * Firebase Functions - AI Servisleri & Otomatik Bildirim Motoru
 * Güvenlik: Kimlik doğrulama zorunlu, API anahtarları sunucu tarafında korunur.
 */

const { setGlobalOptions } = require('firebase-functions/v2');
setGlobalOptions({ region: 'europe-west1', maxInstances: 10 });

const { onCall, onRequest, HttpsError } = require('firebase-functions/v2/https');
const { onDocumentCreated, onDocumentWritten } = require('firebase-functions/v2/firestore');
const axios = require('axios');
const admin = require('firebase-admin');

/**
 * ⚠️ v1.8.5 — Bildirim gonderiminin TEK KAPISI.
 *
 * Dort tetikleyici de FCM TOPIC'ine yayin yapiyordu; topic aboneligi
 * istemci tarafinda ve kimlik dogrulamasiz oldugu icin uid'i bilen herkes
 * bir hastanin ilac bildirimlerini — SOS'ta TELEFON NUMARASI ve KONUM
 * dahil — alabiliyordu. Gerekcenin tamami: `notify.js` dosya basi.
 */
const {
  NOTIFICATION_CHANNELS,
  getAuthorizedCaregiverTokens,
  getPatientToken,
  getPatientIdentity,
  sanitizeAlertNote,
  buildMapsUrl,
  buildDoseActionData,
  isStaleDoseLog,
  isActiveAlertRecipient,
  sendToTokens,
} = require('./notify');

const {
  MAX_PROMPT_CHARS,
  MAX_SEARCH_PROMPT_CHARS,
  MAX_BARCODE_CHARS,
  consumeAiQuota,
} = require('./aiGuard');

if (!admin.apps.length) {
  try {
    admin.initializeApp();
  } catch (e) {
    console.warn('Firebase Admin başlatma uyarısı:', e.message);
  }
}

/**
 * ⚠️ v1.9.0 — API ANAHTARLARI ARTIK GOOGLE SECRET MANAGER'DA.
 *
 * ── Nereden geldik ────────────────────────────────────────────────────────
 * 1. En basta anahtar Firestore'daki `config/ai` dokumanindaydi ve
 *    `firestore.rules` onu `allow read: if true` ile aciyordu — yani KIMLIK
 *    DOGRULAMASI OLMADAN internete acikti (bkz. v1.8.9).
 * 2. v1.7.4 istemci katmanini kaldirdi ve anahtarlari `.env` dosyasina aldi.
 *    O turun commit basligi "Secret Manager'a tasindi" diyordu AMA kod
 *    `process.env` okumaya devam ediyordu: gercekte Secret Manager'a hic
 *    gecilmemisti. Bu tur o farki kapatiyor.
 *
 * ── `.env` neden yeterli degil ────────────────────────────────────────────
 * `firebase deploy` `.env` icerigini fonksiyonun ortam degiskenleri olarak
 * DUZ METIN halinde gomer. Sonuc:
 *   - Cloud Console'da fonksiyonun detay sayfasini gorebilen HERKES okur
 *     (Viewer rolu bile yeter — "gizli" degil, yalnizca "gorunmez" saniliyor)
 *   - Deploy eden makinede dosya olarak durur, yedeklere/senkronlara sizar
 *   - Versiyonu yok: rotasyon "dosyayi degistir + yeniden deploy" demek,
 *     eski degerin nerede kaldigini kimse bilmez
 *   - Kim ne zaman okudu sorusunun cevabi yok
 *
 * ── Secret Manager ne veriyor ─────────────────────────────────────────────
 *   - Beklemede SIFRELI, erisim IAM ile (`roles/secretmanager.secretAccessor`)
 *   - VERSIYONLU: rotasyon = yeni versiyon; eskisi `disable` edilir ve
 *     gerekirse geri alinir
 *   - Erisim denetim kaydina (audit log) yazilir
 *   - Deponun icinde HICBIR yerde durmaz
 *
 * ── Dikkat edilmesi gereken tek sey ───────────────────────────────────────
 * `.value()` YALNIZCA istek isleyicisinin ICINDE cagrilabilir. Modul
 * kapsaminda cagirmak deploy analizi sirasinda bos deger dondurur ve
 * fonksiyon "yapilandirilmamis" sanilir — bu yuzden asagida her okuma
 * handler'in ilk satirlarindadir, eskiden oldugu gibi dosya basinda DEGIL.
 *
 * Kurulum ve rotasyon adimlari: docs/YAYIN_ONCESI_ACIK_MADDELER.md → A1.
 * IAM rolleri tanimli: roles/secretmanager.secretAccessor
 */
const { defineSecret } = require('firebase-functions/params');

const geminiApiKey = defineSecret('GEMINI_API_KEY');

/**
 * Tüm AI çağrılarının modeli. `gemini-2.0-*` 2026-06-01'de kapatıldı; model
 * değiştirirken https://ai.google.dev/gemini-api/docs/deprecations'a bak.
 *
 * Düşünme token'ları `maxOutputTokens` bütçesinden düşer: seviye yükselirse
 * yanıt yarıda kesilebilir ya da boş dönebilir. `temperature` gönderilmez;
 * bu model yok sayıyor, sonraki nesiller 400 döndürecek.
 */
const GEMINI_MODEL = 'gemini-3.5-flash-lite';
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
const GEMINI_THINKING_CONFIG = { thinkingLevel: 'minimal' };

/**
 * Gemini API anahtarı URL sorgusuna (`?key=`) KONMAZ, `x-goog-api-key`
 * başlığıyla gönderilir: URL'ler HTTP istemcisi/proxy/hata günlüklerine ve
 * istisna mesajlarına sızar, başlıklar sızmaz.
 */
function geminiRequestConfig(apiKey, extra = {}) {
  return {
    ...extra,
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
  };
}

/**
 * Kullanıcı başı günlük AI kotası (Firestore transaction). Kota ÇAĞRIDAN ÖNCE
 * tüketilir; sayaç okunamazsa REDDEDİLİR (fail-closed) — aksi halde tek bir
 * Firestore hatası maliyet korumasını devre dışı bırakırdı.
 */
async function enforceAiQuota(uid) {
  let quota;
  try {
    quota = await consumeAiQuota(admin.firestore(), uid);
  } catch (err) {
    console.error('[aiQuota] Kota kontrolü hatası:', err);
    throw new HttpsError('unavailable', 'AI servisi şu anda kullanılamıyor, lütfen tekrar deneyin.');
  }

  if (!quota.allowed) {
    console.warn(`[aiQuota] Günlük kota aşıldı: uid=${uid} count=${quota.count}/${quota.limit}`);
    throw new HttpsError(
      'resource-exhausted',
      'Günlük AI kullanım sınırına ulaştınız. Lütfen yarın tekrar deneyin.'
    );
  }
}

/**
 * Gemini ile ilaç ara (onCall)
 */
exports.geminiSearch = onCall({ secrets: [geminiApiKey] }, async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Bu servisi kullanmak için giriş yapmalısınız.');
  }

  const { prompt, barcode } = request.data || {};
  if (!prompt && !barcode) {
    throw new HttpsError('invalid-argument', 'prompt veya barcode parametresi gereklidir.');
  }
  if (
    (prompt !== undefined && typeof prompt !== 'string') ||
    (barcode !== undefined && typeof barcode !== 'string')
  ) {
    throw new HttpsError('invalid-argument', 'prompt ve barcode metin olmalıdır.');
  }
  if (prompt && prompt.length > MAX_SEARCH_PROMPT_CHARS) {
    throw new HttpsError('invalid-argument', 'prompt çok uzun.');
  }
  if (barcode && barcode.length > MAX_BARCODE_CHARS) {
    throw new HttpsError('invalid-argument', 'barcode çok uzun.');
  }

  // v1.9.0: sir YALNIZCA burada, handler icinde okunur.
  const GEMINI_API_KEY = geminiApiKey.value();
  if (!GEMINI_API_KEY) {
    throw new HttpsError('unavailable', 'Gemini API servisi henüz yapılandırılmamış.');
  }

  // App Check IZLEME (zorunlu degil): dogrulanmis/dogrulanmamis cagri orani icin
  // yalniz isaret loglanir; uid LOGLANMAZ.
  console.log('[appCheck]', JSON.stringify({ fn: 'geminiSearch', verified: Boolean(request.app) }));

  await enforceAiQuota(request.auth.uid);

  const searchPrompt = barcode
    ? `Bu barkodlu ilaç hakkında bilgi ver: ${barcode}. İlaç adı, etken madde, kullanım dozu ve yan etkileri hakkında bilgi ver. Türkçe yanıt ver.`
    : prompt;

  try {
    const response = await axios.post(
      GEMINI_URL,
      {
        contents: [{ parts: [{ text: searchPrompt }] }],
        generationConfig: {
          thinkingConfig: GEMINI_THINKING_CONFIG,
          maxOutputTokens: 2048,
        },
      },
      geminiRequestConfig(GEMINI_API_KEY)
    );

    const result = response.data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return { success: true, result };
  } catch (error) {
    console.error('Gemini API error:', error.message);
    throw new HttpsError('internal', 'AI servisi yanıt vermedi.');
  }
});

/**
 * Genel amaçlı Gemini üretimi (onCall) — metin ve/veya görsel.
 *
 * ⚠️ v1.7.4 (Faz 0.3): İstemci eskiden APK'ya GÖMÜLÜ bir API anahtarıyla
 * doğrudan `generativelanguage.googleapis.com`a istek atıyordu. Anahtar
 * Hermes bytecode'undan çıkarılabildiği için kota/fatura istismarına açıktı;
 * ayrıca `config/ai` dokümanı kimlik doğrulamasız okunabildiğinden anahtarlar
 * oradan da sızıyordu. Tüm AI çağrıları artık BURADAN geçer.
 *
 * Güvenlik notları:
 *  - `request.auth` zorunlu.
 *  - Model sabit (`GEMINI_MODEL`): istemci keyfi model/endpoint enjekte edemez.
 *  - Görsel boyutu sınırlı (base64 ~8 MB) — bellek/maliyet koruması.
 *  - ÜRÜN KARARI 2026-12-20: pahalı model kullanılmaz ve `maxOutputTokens` üst
 *    sınırı 4096 (istemci en çok 4096 ister).
 */
const MAX_INLINE_IMAGE_CHARS = 8 * 1024 * 1024; // base64 karakter sayısı

exports.geminiGenerate = onCall({ secrets: [geminiApiKey] }, async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Bu servisi kullanmak için giriş yapmalısınız.');
  }

  const { prompt, imageBase64, imageMimeType, maxOutputTokens } =
    request.data || {};

  if (typeof prompt !== 'string' || prompt.trim().length === 0) {
    throw new HttpsError('invalid-argument', 'prompt parametresi gereklidir.');
  }
  if (prompt.length > MAX_PROMPT_CHARS) {
    throw new HttpsError('invalid-argument', 'prompt çok uzun.');
  }
  if (imageBase64 !== undefined) {
    if (typeof imageBase64 !== 'string' || imageBase64.length === 0) {
      throw new HttpsError('invalid-argument', 'imageBase64 geçersiz.');
    }
    if (imageBase64.length > MAX_INLINE_IMAGE_CHARS) {
      throw new HttpsError('invalid-argument', 'Görsel çok büyük.');
    }
  }
  // v1.9.0: sir YALNIZCA burada, handler icinde okunur.
  const GEMINI_API_KEY = geminiApiKey.value();
  if (!GEMINI_API_KEY) {
    throw new HttpsError('unavailable', 'Gemini API servisi henüz yapılandırılmamış.');
  }

  // App Check IZLEME (zorunlu degil): dogrulanmis/dogrulanmamis cagri orani icin
  // yalniz isaret loglanir; uid LOGLANMAZ.
  console.log('[appCheck]', JSON.stringify({ fn: 'geminiGenerate', verified: Boolean(request.app) }));

  await enforceAiQuota(request.auth.uid);

  const parts = [{ text: prompt }];
  if (imageBase64) {
    parts.push({
      inlineData: {
        mimeType: typeof imageMimeType === 'string' ? imageMimeType : 'image/jpeg',
        data: imageBase64,
      },
    });
  }

  try {
    const response = await axios.post(
      GEMINI_URL,
      {
        contents: [{ parts }],
        generationConfig: {
          thinkingConfig: GEMINI_THINKING_CONFIG,
          maxOutputTokens:
            typeof maxOutputTokens === 'number' ? Math.min(Math.max(maxOutputTokens, 64), 4096) : 2048,
        },
      },
      geminiRequestConfig(GEMINI_API_KEY, { timeout: 60000 })
    );

    const result = response.data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return { success: true, result, model: GEMINI_MODEL };
  } catch (error) {
    console.error('geminiGenerate error:', error.message);
    throw new HttpsError('internal', 'AI servisi yanıt vermedi.');
  }
});


/**
 * ⚠️ v1.7.4 — `health` KALDIRILDI (Faz 0.2, KRİTİK GÜVENLİK)
 *
 * Eski hâli `onRequest({ cors: true })` idi, yani KİMLİK DOĞRULAMASIZ public
 * HTTPS endpoint. Tek bir GET isteği ile:
 *   - `users` koleksiyonunun TAMAMI (uid, isim, e-posta, FCM/Expo push token),
 *   - `caregiverRelationships` tamamı (telefon numaraları, bakıcı token'ları)
 * JSON olarak dönüyordu; `?testPatientId=<uid>` parametresiyle de HERHANGİ bir
 * hastanın bakıcılarına push bildirimi gönderilebiliyordu.
 *
 * "Sağlık kontrolü" için kullanıcı verisi döndürmek hiçbir koşulda doğru
 * değil. Servis durumu gerekiyorsa kimlik doğrulamalı `onCall` + admin claim
 * arkasında, YALNIZCA sayaç/durum döndüren bir fonksiyon yazılmalı.
 *
 * NOT: Bu fonksiyon canlıya deploy edilmiş olabilir; kodu silmek yetmez,
 * `firebase functions:delete health` ile ortamdan da kaldırılmalıdır.
 */

/**
 * HESAP VE VERİ SİLME (KVKK md. 7/11-e, GDPR md. 17, Google Play veri silme
 * politikası). Ayrı dosyada, çünkü gerekçesi uzun ve tek başına okunmalı:
 * bkz. `deleteMyAccount.js` dosya başı — özetle uygulamada var olan
 * `deleteAccount()` YALNIZCA Auth kaydını siliyordu ve hiçbir yerden
 * çağrılmıyordu; çağrılsaydı sağlık verisini sunucuda ULAŞILAMAZ hâlde
 * bırakacaktı.
 */
exports.deleteMyAccount = require('./deleteMyAccount').deleteMyAccount;

/**
 * ⚡ BAKICI DAVETİ — sunucu otoritesi (K1 kök nedeni).
 *
 * Davet kodu istemcide `Math.random()` ile 6 hane üretiliyordu (≈1.29×10⁹) ve
 * `firestore.rules`'taki açık `allow get` sayesinde kod uzayı `getDoc`
 * döngüsüyle taranabiliyordu. Artık kod SUNUCUDA CSPRNG ile 12 hane
 * (≈1.67×10¹⁸, ölçülmüş 60.53 bit) üretiliyor ve kabul rate-limit + ATOMIK
 * transaction ile işleniyor (tekrar oynatma yapısal olarak kapanıyor).
 *
 * ⚠️ Bu tek başına brute-force'u BİTİRMEZ: enumeration `getDoc` üzerinden
 * yapılır ve ona callable değil firestore.rules karar verir. Kademeli yayın
 * planı `inviteService.js` dosya başında — son adım `allow get`'i sahibiyle
 * sınırlamak ve bu istemci yayılmadan YAPILMAMALI.
 */
exports.createCaregiverInvite = require('./caregiverInvites').createCaregiverInvite;
exports.redeemCaregiverInvite = require('./caregiverInvites').redeemCaregiverInvite;
// Eski rastgele kimlikli ilişkilerin taşınması (istemci artık doğrudan yazamaz).
exports.migrateCaregiverRelationshipIds = require('./caregiverInvites').migrateCaregiverRelationshipIds;

// Super admin paneli (`admin/`): yalnız toplu sayılar; yetki kapısı `adminAuth.js`.
exports.adminGetStats = require('./adminStats').adminGetStats;
exports.adminRefreshStats = require('./adminStats').adminRefreshStats;
exports.adminStatsNightly = require('./adminStats').adminStatsNightly;

/**
 * ⚡ OTOMATİK CLOUD TRIGGER: Hasta İlaç Aldığında/Atladığında Bakıcıya Anında FCM Gönder
 * Hem Topic (`patient_{userId}`) hem Direct Token ile çift hat üzerinden garanti iletim.
 */
exports.onMedicineLogCreated = onDocumentCreated('users/{userId}/medicineLogs/{logId}', async (event) => {
  const snapshot = event.data;
  if (!snapshot) return;

  const logData = snapshot.data();
  const userId = event.params.userId;
  const status = logData.status;

  console.log(`[onMedicineLogCreated] Event tetiklendi: userId=${userId}, status=${status}`);

  if (status !== 'taken' && status !== 'skipped' && status !== 'missed') {
    console.log(`[onMedicineLogCreated] Status '${status}' bildirim gerektirmiyor.`);
    return;
  }

  if (isStaleDoseLog(logData)) {
    console.log('[onMedicineLogCreated] Eski doz kaydı (toplu eşitleme), bildirim gönderilmedi.');
    return;
  }

  try {
    const db = admin.firestore();

    // 1. Hasta adını al
    let patientName = 'Hastanız';
    try {
      const userDoc = await db.collection('users').doc(userId).get();
      if (userDoc.exists) {
        const uData = userDoc.data();
        patientName = uData.displayName || uData.name || 'Hastanız';
      }
    } catch (_uErr) {}

    const medicineName = logData.medicineName || 'İlaç';
    const scheduledTime = logData.scheduledTime || '';
    const time = scheduledTime.includes('T') ? scheduledTime.split('T')[1].slice(0, 5) : scheduledTime;

    const isTaken = status === 'taken';
    const title = isTaken ? `🎉 ${patientName} İlacını Aldı!` : `⚠️ ${patientName} İlacını Atladı`;
    const body = isTaken
      ? `${medicineName} (${time}) dozunu başarıyla tamamladı.`
      : `${medicineName} (${time}) dozunu atladı.`;

    const notificationPayload = {
      title,
      body,
    };

    const dataPayload = {
      title,
      body,
      type: 'caregiver_alert',
      patientId: userId,
      patientName,
      medicineName,
      status,
      scheduledTime,
      // "Hasta Aldı" eylemi için: günlü doz zamanı + ilaç/hatırlatma kimliği.
      ...buildDoseActionData(logData),
    };

    const collapseKey = `patient_${userId}_${time || 'log'}_${status}`;
    const notificationTag = `med_log_${userId}_${status}`;

    const androidConfig = {
      priority: 'high',
      collapseKey,
      notification: {
        channelId: NOTIFICATION_CHANNELS.CAREGIVER_ALERT,
        sound: 'default',
        priority: 'max',
        visibility: 'public',
        defaultVibrateTimings: true,
        tag: notificationTag,
      },
    };

    /*
     * ⚠️ v1.8.5 — TOPIC YAYINI KALDIRILDI (VERİ SIZINTISI).
     *
     * Eski hâli: `admin.messaging().send({ topic: `patient_${userId}`, ... })`
     * FCM topic aboneliği istemci tarafındadır ve kimlik doğrulaması
     * gerektirmez; uid'i bilen herkes `subscribeToTopic('patient_<uid>')`
     * ile bu hastanın ilaç bildirimlerini almaya başlayabiliyordu ve
     * sunucuda "bu kişi gerçekten bakıcı mı" diye soran hiçbir yer yoktu.
     * Ayrıntı: `notify.js` dosya başı.
     *
     * Bu fonksiyonun eski yorumu "hem Topic hem Direct Token ile ÇİFT HAT"
     * diyordu ama kodda token hattı HİÇ YOKTU.
     */
    const { tokens, relationshipRefs } = await getAuthorizedCaregiverTokens(db, userId);

    await sendToTokens(
      db,
      tokens,
      { notification: notificationPayload, data: dataPayload, android: androidConfig },
      { label: `onMedicineLogCreated/${status}`, relationshipRefs }
    );
  } catch (error) {
    console.error('[onMedicineLogCreated] Hata:', error);
  }
});

/**
 * ⚡ OTOMATİK CLOUD TRIGGER: Bakıcı Hastaya Hatırlatıcı Gönderdiğinde Hastaya Anında FCM Gönder
 */
exports.onRemoteReminderCreated = onDocumentCreated('users/{userId}/remoteReminders/{reminderId}', async (event) => {
  const snapshot = event.data;
  if (!snapshot) return;

  const reminder = snapshot.data();
  const userId = event.params.userId;

  try {
    const db = admin.firestore();

    // v1.8.5: Bu satir ZATEN VARDI ama kullanilmiyordu; asagida `user_{uid}`
    // topic'ine yayin yapiliyordu. Yani guvenli yol yazilmis, baglanmamisti.
    const token = await getPatientToken(db, userId);
    if (!token) {
      console.log(`[onRemoteReminderCreated] Hasta ${userId} icin token yok, atlandi`);
      return;
    }

    const caregiverName = reminder.caregiverName || 'Bakıcınız';
    const medicineName = reminder.medicineName || 'İlacınızı';
    const messageText = reminder.customMessage || `${caregiverName} size ${medicineName} ilacınızı hatırlattı.`;

    const notificationPayload = {
      title: `📢 ${caregiverName} Hatırlatması`,
      body: messageText,
    };

    const dataPayload = {
      title: `📢 ${caregiverName} Hatırlatması`,
      body: messageText,
      type: 'patient_remote_reminder',
      reminderId: event.params.reminderId,
      caregiverName,
      medicineName,
      scheduledTime: reminder.scheduledTime || '',
    };

    const collapseKey = `reminder_${event.params.reminderId}`;
    const notificationTag = `reminder_${event.params.reminderId}`;

    const androidConfig = {
      priority: 'high',
      collapseKey,
      notification: {
        channelId: NOTIFICATION_CHANNELS.PATIENT_REMINDER,
        sound: 'default',
        priority: 'max',
        visibility: 'public',
        defaultVibrateTimings: true,
        tag: notificationTag,
      },
    };

    // v1.8.5: `user_{userId}` topic yayini yerine hastanin KENDI token'i.
    // Topic aboneligi kimlik dogrulamasiz oldugu icin uid'i bilen herkes
    // bu hatirlatmalari alabiliyordu (bkz. notify.js dosya basi).
    await sendToTokens(
      db,
      [token],
      { notification: notificationPayload, data: dataPayload, android: androidConfig },
      { label: 'onRemoteReminderCreated' }
    );
  } catch (error) {
    console.error('[onRemoteReminderCreated] Hata:', error);
  }
});

/**
 * 🚨 OTOMATİK CLOUD TRIGGER: Hasta Acil Durum SOS Butonuna Bastığında Tüm Bakıcılara Anında Yüksek Öncelikli Sirenli FCM Gönder
 */
exports.onEmergencyAlertCreated = onDocumentCreated('users/{userId}/emergencyAlerts/{alertId}', async (event) => {
  const snapshot = event.data;
  if (!snapshot) return;

  const alertData = snapshot.data();
  const userId = event.params.userId;
  const alertId = event.params.alertId;

  try {
    const db = admin.firestore();
    const patientName = alertData.patientName || 'Hastanız';
    const customNote = sanitizeAlertNote(alertData.customNote);
    const bodyText = customNote || `${patientName} acil durum butonuna basarak yardım talep etti! Lütfen hemen kontrol edin veya arayın.`;
    const titleText = `🚨 ACİL DURUM: ${patientName} Yardım İstiyor!`;

    const notificationPayload = {
      title: titleText,
      body: bodyText,
    };

    const dataPayload = {
      title: titleText,
      body: bodyText,
      type: 'emergency_sos',
      alertId,
      patientId: userId,
      patientName,
      patientPhone: alertData.patientPhone || '',
      customNote,
      mapsUrl: alertData.location?.mapsUrl || '',
      createdAt: alertData.createdAt || new Date().toISOString(),
      channelId: NOTIFICATION_CHANNELS.SOS,
      sound: 'sound_urgent_alert',
    };

    const collapseKey = `sos_${alertId}`;
    const notificationTag = `sos_${alertId}`;

    const androidConfig = {
      priority: 'high',
      collapseKey,
      notification: {
        channelId: NOTIFICATION_CHANNELS.SOS,
        sound: 'sound_urgent_alert',
        priority: 'max',
        visibility: 'public',
        defaultVibrateTimings: true,
        tag: notificationTag,
      },
    };

    /*
     * ⚠️ v1.8.5 — BU EN AĞIR SIZINTIYDI.
     *
     * SOS bildirimi `patient_{userId}` topic'ine yayınlanıyordu ve
     * `dataPayload` içinde **`patientPhone`** ile **`mapsUrl`** (konum) var.
     * FCM topic aboneliği kimlik doğrulaması gerektirmediği için, uid'i
     * bilen herhangi biri hastanın telefon numarasını ve konumunu
     * alabiliyordu. Ayrıntı: `notify.js` dosya başı.
     *
     * ÜRÜN KARARI 2026-12-20: SOS `canReceiveAlerts` bayrağından bağımsız,
     * tüm AKTİF bakıcılara gider (bayrak yalnız doz uyarıları).
     */
    const { tokens, relationshipRefs } = await getAuthorizedCaregiverTokens(db, userId, {
      requireAlertsPermission: false,
    });

    await sendToTokens(
      db,
      tokens,
      { notification: notificationPayload, data: dataPayload, android: androidConfig },
      { label: 'onEmergencyAlertCreated', relationshipRefs }
    );
  } catch (error) {
    console.error('[onEmergencyAlertCreated] Hata:', error);
  }
});

/**
 * 🚨 OTOMATİK CLOUD TRIGGER: Bakıcı /caregiverAlerts koleksiyonuna acil durum yazıldığında bakıcıya doğrudan FCM uyarısı gönder
 */
exports.onCaregiverAlertCreated = onDocumentCreated('users/{caregiverId}/caregiverAlerts/{alertId}', async (event) => {
  const snapshot = event.data;
  if (!snapshot) return;

  const alertData = snapshot.data();
  const caregiverId = event.params.caregiverId;

  // Sadece acil durum SOS alert'leri için özel siren bildirimi tetikle
  if (alertData.type !== 'emergency_sos' && alertData.type !== 'EMERGENCY_SOS') {
    return;
  }

  try {
    const db = admin.firestore();

    /*
     * Y2 — İLİŞKİ DOĞRULAMASI. Bu doküman bakıcının KENDİ alt koleksiyonuna
     * yazılıyor ve `patientId` yazanın BEYANI: tetikleyici eskiden bunu
     * doğrulamadan, hastanın adı/telefonu/konumuyla sirenli push gönderiyordu.
     * İlişkisi olmayan biri (Firestore kuralı açığıyla ya da bakıcının kendi
     * kutusuna yazarak) bir kullanıcının cihazına sahte SOS yollayabilirdi.
     * Artık (patientId, caregiverId) ilişkisi Admin SDK ile okunur ve ancak
     * VAR + AKTİF ise push gider (SOS izin bayrağından bağımsız; ÜRÜN KARARI
     * 2026-12-20, `getAuthorizedCaregiverTokens` SOS çağrısıyla aynı politika).
     */
    const authorized = await isActiveAlertRecipient(db, alertData.patientId, caregiverId, {
      requireAlertsPermission: false,
    });
    if (!authorized) {
      console.warn(
        `[onCaregiverAlertCreated] Yetkili aktif iliski YOK, push atlandi: caregiverId=${caregiverId} alertId=${event.params.alertId}`
      );
      return;
    }

    /*
     * Ad/telefon SUNUCUDAN: alert dokümanındaki `patientName`/`patientPhone`
     * yazanın beyanı (ilişkisi doğrulanan ama başka bir ad/telefon beyan eden
     * hasta yanıltıcı SOS yollayabilirdi). `patientId` kural gereği yazanın
     * uid'i; kimlik ondan türetilir. Konum yalnızca sayısal koordinattan
     * yeniden kurulur (beyan edilen `mapsUrl` dizgesine güvenilmez).
     */
    const { patientName, patientPhone } = await getPatientIdentity(db, alertData.patientId);
    // Serbest metin: kilit ekranında sirenli görünür → uzunluk/URL/satır sınırı.
    const customNote = sanitizeAlertNote(alertData.customNote);
    const bodyText = customNote || `${patientName} acil durum butonuna basarak yardım talep etti! Lütfen hemen kontrol edin veya arayın.`;
    const titleText = `🚨 ACİL DURUM: ${patientName} Yardım İstiyor!`;

    const notificationPayload = {
      title: titleText,
      body: bodyText,
    };

    const dataPayload = {
      title: titleText,
      body: bodyText,
      type: 'emergency_sos',
      alertId: event.params.alertId,
      patientId: alertData.patientId || '',
      patientName,
      patientPhone,
      customNote,
      mapsUrl: buildMapsUrl(alertData.location),
      createdAt: alertData.createdAt || new Date().toISOString(),
      channelId: NOTIFICATION_CHANNELS.SOS,
      sound: 'sound_urgent_alert',
    };

    const collapseKey = `sos_${event.params.alertId}`;
    const notificationTag = `sos_${event.params.alertId}`;

    const androidConfig = {
      priority: 'high',
      collapseKey,
      notification: {
        channelId: NOTIFICATION_CHANNELS.SOS,
        sound: 'sound_urgent_alert',
        priority: 'max',
        visibility: 'public',
        defaultVibrateTimings: true,
        tag: notificationTag,
      },
    };

    /*
     * v1.8.5: `user_{caregiverId}` topic yayini yerine bakicinin KENDI
     * token'i. Burada dokuman zaten BAKICININ kendi alt koleksiyonunda
     * (users/{caregiverId}/caregiverAlerts) — yani yetki kontrolu Firestore
     * kurallarinda yapilmis durumda; eksik olan tek sey bildirimin yalnizca
     * O kisiye gitmesiydi. Topic aboneligi kimlik dogrulamasiz oldugu icin
     * caregiverId'yi bilen herkes hastanin TELEFONU ve KONUMUNU
     * iceren bu SOS bildirimini alabiliyordu.
     */
    const token = await getPatientToken(db, caregiverId);
    if (!token) {
      console.log(`[onCaregiverAlertCreated] Bakici ${caregiverId} icin token yok, atlandi`);
      return;
    }

    await sendToTokens(
      db,
      [token],
      { notification: notificationPayload, data: dataPayload, android: androidConfig },
      { label: 'onCaregiverAlertCreated' }
    );
  } catch (error) {
    console.error('[onCaregiverAlertCreated] Hata:', error);
  }
});

/**
 * ⚡ OTOMATİK CLOUD TRIGGER: Hasta programını değiştirince (hatırlatmayı/ilacı kapatma, silme,
 * saat ya da gün değişikliği) bakıcının telefonundaki kurulu doz bildirimleri eşitlensin.
 */
const { handleScheduleWrite, handleRelationshipWrite } = require('./scheduleChange');

exports.onMedicineWritten = onDocumentWritten('users/{userId}/medicines/{medicineId}', (event) =>
  handleScheduleWrite('medicines', event)
);
exports.onReminderTimeWritten = onDocumentWritten('users/{userId}/reminderTimes/{timeId}', (event) =>
  handleScheduleWrite('reminderTimes', event)
);

/** İlişki bitince ya da program izni kapanınca bakıcının telefonundaki bildirimler silinsin. */
exports.onCaregiverRelationshipWritten = onDocumentWritten(
  'caregiverRelationships/{relationshipId}',
  (event) => handleRelationshipWrite(event)
);
