/**
 * ereceteNotices.ts — Reçete metnindeki ilaç olmayan bölümleri ayıklar.
 *
 * SMS'te ilaçla aynı satırda reçete numarası, türü ya da "geçmiş olsun" yazabilir. Bu ifadeler
 * satırdan kesilir; satırın kendisi ancak ilaca ait hiçbir şey yazmıyorsa atlanır.
 */
import { foldTurkish, readDailyDose } from './ereceteDoseReader';
import { STRENGTH_RE } from './ereceteLineSplitter';

const RECIPE = '(?:e-?\\s?)?recete\\w*';
/** Reçete numarası: en az bir rakam içerir ("2QJQRFP"); rakamsız sözcük ilaç adı olabilir. */
const CODE = '(?=[a-z]*\\d)[a-z0-9]{5,10}\\b';
const COLOR = 'kirmizi|yesil|turuncu|mor|normal';

/**
 * Kesilecek ifadeler (katlanmış metinde). Yalnız değeri tanınan başlıklar kesilir: "RECETE TURU:
 * PAROL" gibi bir satırda ilaç adı başlığın değeri sanılıp silinmemelidir.
 */
const NOTICE_RE = new RegExp(
  [
    `\\b${RECIPE}\\s+(?:alt\\s+)?tur\\w*\\s*:\\s*(?:${COLOR}|ayaktan|gunubirlik|yatan)\\b(?:\\s+(?:recete|hasta)\\b)?`,
    `\\b${RECIPE}\\s+tarih\\w*\\s*:?\\s*\\d[\\d./-]*(?:\\s+\\d{1,2}:\\d{2}(?::\\d{2})?)?`,
    `\\b(?:(?:${RECIPE}|takip)\\s+(?:numara\\w*|no|kod\\w*)|numaraniz)\\s*[:#-]?\\s*${CODE}`,
    `\\b${CODE}\\s*(?:nolu|numarali|no'lu)\\s+${RECIPE}\\s*:?`,
    `\\b(?:${COLOR})\\s+${RECIPE}(?:\\s+tabi\\w*)?\\s*:?`,
    `\\b${RECIPE}\\s*:`,
    '\\bgecmis\\s+olsun(?:\\s+dile\\w*)?',
    '\\b(?:acil\\s+)?sifalar(?:\\s+dile\\w*)?',
    '\\bdileriz\\b',
    '\\bmersis(?:\\s+no)?\\s*:?\\s*\\d*',
  ].join('|'),
  'g'
);

/** Öğüt cümlesinde geçebilen sözcükler; başka bir sözcük ilaç adı olabileceği için cümle kesilmez. */
const ADVICE_WORD =
  '(?:duzenli|duzenlice|olarak|mutlaka|lutfen|eksiksiz|(?:zaman|saat|vakt)inda|saatinde|vaktinde|' +
  '(?:doktor|hekim)\\w*|onerdigi|belirttigi|soyledigi|tarif|edildigi|ettigi|sekilde|gibi|' +
  'kullan\\w*|al(?:in|iniz|mayi|maniz|inmali\\w*)|ic(?:iniz|meyi|meniz)|unutma\\w*)';

/**
 * İlaç satırlarını birbirinden ayıran genel metin: liste başlığı ("ILACLARINIZ:") ve doz yazmayan
 * öğüt ("ilaçlarınızı düzenli kullanınız"). Doz ya da talimat yazan öğüt kesilmez; ilaca aittir.
 */
const GENERAL_TEXT_RE = new RegExp(
  `\\bilaclar(?:iniz)?\\s*:|\\bilac(?:lar)?(?:iniz)?i(?:\\s+${ADVICE_WORD})+(?=[\\s.,;!)-]*$|\\s*[.;!])`,
  'g'
);

/** Kesilemeyen başlık kalıntısı: hasta adı, bilinmeyen reçete başlığı, SMS gönderici kodu. */
const NOTICE_NAME_RE = /^sn\.|recete|numaraniz|^b\d{3}$/;

export function isNoticeName(name: string): boolean {
  return NOTICE_NAME_RE.test(foldTurkish(name));
}

/** Metinde bir ilaca ait doz, güç, kutu miktarı ya da liste numarası ("1. PAROL") yazıyor mu? */
export function mentionsMedicine(text: string): boolean {
  const folded = foldTurkish(text);
  return (
    STRENGTH_RE.test(folded) ||
    /\d\s*(?:adet|kutu|sise|paket|flakon)\b/.test(folded) ||
    /(?:^|\s)\d{1,2}[.)-]\s*[a-z]/.test(folded) ||
    readDailyDose(folded).isStated
  );
}

/** `pattern`'e uyan yerleri metinden çıkarır, aralarında kalan dolu parçaları verir. */
function cutOut(text: string, pattern: RegExp): string[] {
  const cuts = [...foldTurkish(text).matchAll(pattern)];
  if (cuts.length === 0) return [text];
  const starts = [0, ...cuts.map(m => m.index + m[0].length)];
  return starts
    .map((start, i) => text.slice(start, cuts[i]?.index))
    .map(part => part.replace(/^[\s.,;:)-]+|[\s.,;:(-]+$/g, ''))
    .filter(part => part.length > 0);
}

/** Satırın ilaçla ilgili parçaları. `segment` `normalizeInput`'tan geçmiş olmalıdır. */
export function removeNotices(segment: string): string[] {
  return cutOut(segment, GENERAL_TEXT_RE).flatMap(part => {
    const pieces = cutOut(part, NOTICE_RE);
    const hasNotice = pieces.length !== 1 || pieces[0] !== part;
    return hasNotice && !mentionsMedicine(part) ? [] : pieces;
  });
}
