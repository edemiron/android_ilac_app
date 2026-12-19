/**
 * Gemini callable'ları için kötüye kullanım korumaları.
 *
 * ── Neden ─────────────────────────────────────────────────────────────────
 * `geminiGenerate` / `geminiSearch` yalnızca "giriş yapmış olmayı" istiyordu.
 * Ücretsiz e-posta hesabı açan herkes sınırsız sayıda, sınırsız uzunlukta
 * prompt ile (ve 8 MB'a kadar görselle) çağırabiliyordu; fatura ve kota
 * (Gemini anahtarı tek) istismara açıktı. App Check mobilde KURULU DEĞİL
 * (`enforceAppCheck` açılırsa tüm AI çağrıları düşer), yani tek savunma
 * kullanıcı-başı sınır ve girdi doğrulaması.
 *
 * Saf mantık: `db` parametre olarak gelir, firebase-functions'a bağımlı
 * değildir (mobil jest paketinden sahte db ile test edilir).
 */

/**
 * Kullanıcı başı günlük istek üst sınırı (geminiGenerate + geminiSearch ORTAK).
 *
 * ÜRÜN KARARI: sayı tahmindir. Mevcut istemci akışı (barkod/isim arama,
 * prospektüs, görsel analiz) tipik kullanımda günde birkaç çağrı yapar; 100,
 * meşru yoğun kullanımı kırmayacak ama otomasyonu/istismarı anlamlı biçimde
 * sınırlayacak bir tavan olarak seçildi. Premium/ücretsiz ayrımı YOK.
 */
const AI_DAILY_LIMIT = 100;

/** Prompt üst sınırı (karakter). Mevcut istemci prompt'ları ~1-2 KB. */
const MAX_PROMPT_CHARS = 8000;

/** `geminiSearch` için daha dar sınırlar: serbest metin sorgusu / barkod. */
const MAX_SEARCH_PROMPT_CHARS = 2000;
const MAX_BARCODE_CHARS = 64;

const DAY_MS = 86_400_000;

/**
 * UID başına günlük AI kotasını atomik olarak tüketir.
 *
 * Sabit UTC gün kovası (kayan pencere değil): tek doküman okumasıyla
 * transaction içinde hesaplanır; `inviteService.checkAndRecordRedeemAttempt`
 * ile aynı desen. Kota ÇAĞRIDAN ÖNCE tüketilir: sağlayıcı hata verse de
 * deneme sayılır, böylece hata döngüsüyle kota delinemez.
 *
 * @param {import('firebase-admin').firestore.Firestore} db
 * @param {string} uid
 * @param {{ limit?: number, now?: number }} [options]
 * @returns {Promise<{ allowed: boolean, count: number, limit: number }>}
 */
async function consumeAiQuota(db, uid, options = {}) {
  const { limit = AI_DAILY_LIMIT, now = Date.now() } = options;
  const ref = db.collection('aiUsage').doc(uid);
  const dayBucket = Math.floor(now / DAY_MS);

  return db.runTransaction(async tx => {
    const snap = await tx.get(ref);
    const data = (snap.exists && snap.data()) || {};
    const count = data.dayBucket === dayBucket ? data.count || 0 : 0;

    if (count >= limit) {
      return { allowed: false, count, limit };
    }

    tx.set(ref, { uid, dayBucket, count: count + 1, lastRequestAt: now });
    return { allowed: true, count: count + 1, limit };
  });
}

module.exports = {
  AI_DAILY_LIMIT,
  MAX_PROMPT_CHARS,
  MAX_SEARCH_PROMPT_CHARS,
  MAX_BARCODE_CHARS,
  consumeAiQuota,
};
