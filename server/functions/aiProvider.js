/**
 * Yapay zekâ sağlayıcısına giden TEK kapı (OpenAI uyumlu `chat/completions`).
 *
 * Adres ve model kodda sabittir: istemci ikisini de seçemez, böylece hasta verisi
 * başka bir adrese yönlendirilemez. Sağlayıcı bir ARACIDIR; hangi veriyi gördüğü
 * rıza metninde yazar (`mobile/src/components/privacy/consentCopy.ts`). Sağlayıcı
 * değişirse o metin ve `CONSENT_TEXT_VERSION` da değişmelidir.
 *
 * Model seçimi ve ölçümler:
 * docs/archive/v2.5.1_2026-12-28_22-15_yapay-zeka-saglayicisi-degisti.md
 */
const axios = require('axios');

const AI_URL = 'https://yuanyuaicloud.cn/v1/chat/completions';
const AI_MODEL = 'gpt-6.1-sol';

/** İşlev süresi 60 sn: sağlayıcı daha önce kesilir ki istemci düzgün hata alsın. */
const AI_TIMEOUT_MS = 55000;

const MAX_OUTPUT_TOKENS = 4096;

/**
 * Yalnız metin isteklerine eklenir. Yönerge olmadan etkileşim raporu token
 * sınırında kesiliyor ve JSON bozuk geliyordu. Fotoğrafa EKLENMEZ: "en çok 5 madde"
 * kalabalık bir fotoğrafta ilaç düşürebilir.
 */
const TEXT_SYSTEM_PROMPT =
  'Kısa yaz: istenen biçimi eksiksiz doldur, her madde en çok 15 kelimelik tek cümle olsun, ' +
  'özet en çok iki cümle olsun, aynı bilgiyi iki kez yazma. Ciddi uyarıların HEPSİNİ yaz; ' +
  'diğer listelerde en önemli en çok 5 madde ver.';

/**
 * Bazı modeller ilaç adına Latin harfin tıpatıp benzeri Kiril harf karıştırıyor
 * ("Midаlex"). Gözle ayırt edilmez ama ad eşleştirmesini bozar. Yanıtlar yalnız
 * Türkçe/İngilizce olduğu için çeviri güvenlidir.
 */
const CYRILLIC_LOOKALIKES = {
  а: 'a', с: 'c', е: 'e', һ: 'h', і: 'i', ј: 'j', о: 'o', р: 'p', ѕ: 's', у: 'y', х: 'x',
  А: 'A', В: 'B', С: 'C', Е: 'E', Н: 'H', І: 'I', Ј: 'J', К: 'K', М: 'M', О: 'O', Р: 'P',
  Ѕ: 'S', Т: 'T', У: 'Y', Х: 'X',
};

function latinizeLookalikes(text) {
  return text.replace(/[\u0400-\u04FF]/g, letter => CYRILLIC_LOOKALIKES[letter] ?? letter);
}

function buildMessages(prompt, image) {
  if (!image) {
    return [
      { role: 'system', content: TEXT_SYSTEM_PROMPT },
      { role: 'user', content: prompt },
    ];
  }
  const mimeType = /^image\/(jpeg|png|webp)$/.test(image.mimeType) ? image.mimeType : 'image/jpeg';
  return [
    {
      role: 'user',
      content: [
        { type: 'text', text: prompt },
        { type: 'image_url', image_url: { url: `data:${mimeType};base64,${image.base64}` } },
      ],
    },
  ];
}

/**
 * @param {{ apiKey: string, prompt: string, maxTokens?: number,
 *           image?: { base64: string, mimeType?: string } }} request
 * @returns {Promise<string>} yanıt metni (boş olabilir)
 * @throws sağlayıcı hata verirse ya da yanıt token sınırında kesilirse
 */
async function askAi({ apiKey, prompt, maxTokens = MAX_OUTPUT_TOKENS, image }) {
  const response = await axios.post(
    AI_URL,
    {
      model: AI_MODEL,
      messages: buildMessages(prompt, image),
      max_tokens: maxTokens,
      // Varsayılan düzeyde gizli düşünme `max_tokens`'ın yarısını harcıyor.
      reasoning_effort: 'low',
    },
    {
      timeout: AI_TIMEOUT_MS,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    }
  );

  const choice = response.data?.choices?.[0];
  if (choice?.finish_reason === 'length') {
    throw new Error('yanıt token sınırında kesildi');
  }
  return latinizeLookalikes(choice?.message?.content || '');
}

/** Günlüğe yazılabilir hata özeti: istek gövdesi, anahtar ve sağlayıcı mesajı YAZILMAZ. */
function describeAiError(error) {
  const { code, type } = error.response?.data?.error ?? {};
  const reason = [code, type].filter(value => typeof value === 'string' && value).join('/');
  return reason ? `${error.message} (${reason.slice(0, 80)})` : error.message;
}

module.exports = { AI_MODEL, MAX_OUTPUT_TOKENS, askAi, describeAiError };
