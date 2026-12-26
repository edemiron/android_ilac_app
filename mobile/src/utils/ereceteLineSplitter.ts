/**
 * ereceteLineSplitter.ts — Reçete satırını ilaçlara böler.
 *
 * Bir satırda birden çok ilaç yazabilir ("PAROL 500 MG 3x1, MAJEZIK 100 MG 3x1"). Kullanım
 * bilgisinden sonra gelen yeni ad, gücüyle ya da liste numarasıyla yazılmışsa kesin olarak ayrı
 * ilaçtır. Yalnız ad gibi duran bir sözcük varsa ("…3x1, MAJEZIK 3x1") yine ayrılır ama iki
 * parça da `isDoubtful` taşır: ilaç kaybolmaz, tahmin de sessizce kaydedilmez.
 */
import { DOSE_START, foldTurkish, readDailyDose } from './ereceteDoseReader';

/**
 * İlaç adını da içeren serbest satırda talimat ifadesinin başlangıcı. Tek başına "ac" burada
 * SAYILMAZ: "BENZAC AC" gibi ticari adlarda geçer. Tek başına "gece" de öyle ("THERAFLU GECE").
 */
export const INSTRUCTION_PHRASE_RE =
  /\b(?:tok(?:ken)?\b|ac(?:\s+kar[ni]|lik(?:ta)?\b|ken\b)|yemek(?:ten|lerden|le)\b|yemek\s+(?:once|sonra)|(?:gece\s+)?(?:yatmadan|yatarken|uyumadan)\b)/;

const USAGE_START = `${DOSE_START}|${INSTRUCTION_PHRASE_RE.source}|\\b(?:kullanim\\w*(?:\\s+sekli)?|doz\\w*|talimat\\w*)\\s*:`;
/** Satırda ilaç adının bitip kullanım bilgisinin (doz, vakit, talimat, "Kullanım:") başladığı yer. */
export const USAGE_START_RE = new RegExp(USAGE_START);
const ALL_USAGE_STARTS_RE = new RegExp(USAGE_START, 'g');

// ─── Ad olamayacak sözcükler ─────────────────────────────────────────────────

/** Tek başına ilaç adı sayılmayanlar: birim, form, süre, kullanım yolu, rakam ve noktalama. */
const NOT_A_NAME_RE =
  /\b(?:kullanim\w*|sekli|doz(?:u|aj|aji)?|talimat\w*|not|agiz(?:dan)?|oral|yolu(?:yla)?|ile|olarak|her|ve|toplam|tablet|film|tb|tab|kapsul|kap|draje|tane|adet|kutu|sise|paket|flakon|ampul|sase|tup|olcek|damla|ml|mg|mcg|g|gr|iu|gun(?:de|luk)?|hafta(?:da|lik)?|ay|sure(?:yle|since)?|boyunca|luzumu?|halinde|gerektiginde|gerekirse)\b|[\d\s!-/:-@[-`{-~•×–—]+/g;

export function hasMedicineName(text: string): boolean {
  return foldTurkish(text).replace(NOT_A_NAME_RE, '').length > 0;
}

/** Kullanım cümlesine ait sözcükler; adın içinde de geçmezler ("ağrı OLURSA 1x1", "bol SU ile"). */
const SENTENCE_WORD_RE =
  /\b(?:sonra(?:si|ki|sinda)?|once(?:si|ki|sinde)?|karnina|karina|birlikte|beraber|bol|su|suyla|bardak|icin|kadar|ilk|olursa|olunca|olarak|oldugunda|oldukca|varsa|gerekirse|gerektiginde|halinde|ihtiyac\w*|luzum\w*|devam|duzenli|surekli|seferinde|seferde|defada|dozda|dozunda|aliniz|alin|alinir|alinacak|alinmali|iciniz|icilir|icilecek|kullan\w*|uygula\w*|yapil\w*|aciklama\w*|yemek\w*|yemeg\w*|kahvalti\w*|ogun\w*)\b/;

/** Doz cümlesinin bağlaç, sayı, gün, "aç" ve uygulama yeri sözcükleri: ad bunlarla BAŞLAMAZ. */
const NOT_A_NAME_START_RE =
  /^(?:ac|veya|ya|da|de|ila|en|fazla|cok|az|ise|gibi|kez|defa|kere|sefer|saat\w*|dk|dakika|kg|cc|bir|tek|iki|uc|dort|bes|alti|birer|ikiser|ucer|yarim|ceyrek|maksimum|maks|max|azami|ara|arayla|asiri|puf|nefes|fis|pazartesi|sali|carsamba|persembe|cuma|cumartesi|pazar|sag|sol|goze|gozlere|kulaga|burna|cilde|gece|recete\w*|numara\w*)$/;

// ─── Bölme ───────────────────────────────────────────────────────────────────

/** `at` konumu kapanan bir parantezin ("(3x1 - Tok)") içinde mi? */
function isInsideParens(text: string, at: number): boolean {
  const before = text.slice(0, at);
  return before.lastIndexOf('(') > before.lastIndexOf(')') && /^[^(]*\)/.test(text.slice(at));
}

/** Metin doz ifadesinin ortasında mı bitiyor ("3 x", "1.")? Sonraki rakam liste numarası değildir. */
const ENDS_INSIDE_NXM_RE = /\d(?:\s*[x*×]\s*|\.)$/i;

/**
 * Metni ayırıcılardan böler. Parantez içi ("(3x1 - Tok)", "(3 x 1) tok") ve doz ifadesinin
 * ortası ("3 x 1. Tok", "6 - 8 saatte bir") bölünmez: oradaki "1)" ya da "-" ayırıcı değildir.
 */
export function splitOutsideDose(text: string, separator: RegExp): string[] {
  const parts: string[] = [];
  let from = 0;
  for (const m of text.matchAll(separator)) {
    const before = text.slice(0, m.index);
    const inRange =
      /(?:^|\s)\d{1,2}$/.test(before) &&
      /^\s+-\s+\d{1,2}\s*(?:kez|defa|kere|saat|[x*×])/i.test(text.slice(m.index));
    if (isInsideParens(text, m.index) || ENDS_INSIDE_NXM_RE.test(before) || inRange) continue;
    parts.push(text.slice(from, m.index));
    from = m.index + m[0].length;
  }
  parts.push(text.slice(from));
  return parts;
}

const WORD_START_RE = /(^|[\s,;+&()/*•.:–-])(?=[a-z])/g;
export const STRENGTH_RE = /\d\s*(?:mg|mcg|µg|g|gr|iu|ml)\b|%\s*\d/;
/** Güç ve doz yazmayan parça en çok bu kadar sözcükse ad sayılır; uzunu açıklama cümlesidir. */
const MAX_BARE_NAME_WORDS = 3;
/** Ad, güç ve ambalaj bilgisi en çok bu kadar yer tutar; daha uzağa bakmak uzun metni yavaşlatır. */
const MAX_NAME_REACH = 160;
const MAX_MARKER_LENGTH = 24;

/** Yeni adın hemen önündeki işaret: liste numarası/kutu miktarı, ayırıcı ya da hiçbiri. */
function readMarker(before: string): { kind: 'numbered' | 'separator' | 'none'; length: number } {
  const tail = before.slice(-MAX_MARKER_LENGTH);
  const numbered =
    tail.match(/(?:^|[\s,)])(\d{1,2}[.)-]\s*)$/) ??
    tail.match(/(?:^|[\s,)])(\d+\s*(?:adet|kutu|sise|paket|flakon)\s+)$/);
  if (numbered) {
    const rest = before.slice(0, before.length - numbered[1].length);
    const inParens = rest.lastIndexOf('(') > rest.lastIndexOf(')');
    if (!inParens && !ENDS_INSIDE_NXM_RE.test(rest)) {
      return { kind: 'numbered', length: numbered[1].length };
    }
  }
  return { kind: /[,+&]\s*$/.test(tail) ? 'separator' : 'none', length: 0 };
}

/**
 * `at` konumunda yeni bir ilaç başlıyor mu?
 *  - certain: adı ve gücü (ya da liste numarası ve dozu) yazıyor
 *  - doubtful: ad gibi duruyor ama gücü ya da (ayırıcı da yokken) dozu yazmıyor
 *  - unclear: arkasından ikinci bir doz gelen, ad mı cümle mi belli olmayan sözcük; bölünmez
 */
function classifyStart(
  folded: string,
  at: number,
  nextUsage: number,
  marker: 'numbered' | 'separator' | 'none'
): 'certain' | 'doubtful' | 'unclear' | undefined {
  const reach = folded.slice(at, Math.min(nextUsage, at + MAX_NAME_REACH));
  const comma = reach.search(/,(?!\d)/);
  const head = comma === -1 ? reach : reach.slice(0, comma);
  const firstWord = head.match(/^[a-z][a-z0-9]*/)?.[0];
  if (
    !firstWord ||
    !hasMedicineName(firstWord) ||
    NOT_A_NAME_START_RE.test(firstWord) ||
    SENTENCE_WORD_RE.test(firstWord)
  ) {
    return undefined;
  }

  const hasOwnDose =
    at + head.length === nextUsage &&
    readDailyDose(folded.slice(nextUsage, nextUsage + 80)).isStated;
  const strengthAt = head.search(STRENGTH_RE);
  const name = strengthAt === -1 ? head : head.slice(0, strengthAt);
  if (SENTENCE_WORD_RE.test(name)) return hasOwnDose ? 'unclear' : undefined;

  if (strengthAt !== -1 && (hasOwnDose || marker !== 'none')) return 'certain';
  if (marker === 'numbered' && hasOwnDose) return 'certain';
  const isShortName = name.trim().split(/\s+/).length <= MAX_BARE_NAME_WORDS;
  const looksLikeName = isShortName && (marker !== 'none' || strengthAt !== -1);
  return hasOwnDose || looksLikeName ? 'doubtful' : undefined;
}

const CLOSED_PARENS_RE = /\([^()]*\)/g;

function rangesOf(text: string, pattern: RegExp): { start: number; end: number }[] {
  return [...text.matchAll(pattern)].map(m => ({ start: m.index, end: m.index + m[0].length }));
}

export interface MedicineText {
  text: string;
  /** Bölmenin doğruluğundan emin olunamadı; kullanıcı ilacı ve dozu doğrulamalıdır. */
  isDoubtful: boolean;
}

/** Satırı, her biri tek ilaca ait parçalara böler. `line` `normalizeInput`'tan geçmiş olmalıdır. */
export function splitMedicines(line: string): MedicineText[] {
  const folded = foldTurkish(line);
  const usages = rangesOf(folded, ALL_USAGE_STARTS_RE);
  // Doz ifadesinin ("3 x 1", "2 sabah") ve parantezin içindeki sözcük yeni bir ad değildir.
  const nameless = [...usages, ...rangesOf(folded, CLOSED_PARENS_RE)];
  const pieces: MedicineText[] = [];
  let from = 0;
  let isDoubtful = false;

  for (const m of folded.matchAll(WORD_START_RE)) {
    const at = m.index + m[1].length;
    // Yeni ilaç ancak öncekinin kullanım bilgisi başladıktan sonra gelebilir.
    const usage = usages.find(u => u.start >= from);
    if (usage === undefined) break;
    if (usage.start >= at || nameless.some(r => r.start < at && at < r.end)) continue;

    const marker = readMarker(folded.slice(from, at));
    const nextUsage = usages.find(u => u.start >= at)?.start ?? folded.length;
    const start = classifyStart(folded, at, nextUsage, marker.kind);
    if (start === undefined) continue;
    if (start === 'unclear') {
      isDoubtful = true;
      continue;
    }
    const cut = at - marker.length;
    pieces.push({
      text: line.slice(from, cut).replace(/[\s,+&]+$/, ''),
      isDoubtful: isDoubtful || start === 'doubtful',
    });
    from = cut;
    isDoubtful = start === 'doubtful';
  }
  pieces.push({ text: line.slice(from), isDoubtful });
  return pieces;
}
