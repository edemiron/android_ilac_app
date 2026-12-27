/**
 * ereceteLineSplitter.ts — Reçete satırını ilaçlara böler.
 *
 * Bir satırda birden çok ilaç yazabilir ("PAROL 500 MG 3x1, MAJEZIK 100 MG 3x1"). Kullanım
 * bilgisinden sonra gelen yeni ad, gücüyle ya da liste numarasıyla yazılmışsa kesin olarak ayrı
 * ilaçtır. Yalnız ad gibi duran bir sözcük varsa ("…3x1, MAJEZIK 3x1") yine ayrılır ama iki
 * parça da `isDoubtful` taşır: ilaç kaybolmaz, tahmin de sessizce kaydedilmez.
 *
 * Dozdan ÖNCE yazan iki ad ("A 500 MG, B 65 MG 3x1") tek ilacın etken maddeleri olabilir; satırda
 * daha önce bir ilaç ayrılmadıysa bölünmez, `mayNameSeveralMedicines` ile kullanıcıya sorulur.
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
  /\b(?:ilac(?:i|lar\w*|in\w*)?|kullanim\w*|sekli|doz(?:u|aj|aji)?|talimat\w*|not|agiz(?:dan)?|oral|yolu(?:yla)?|ile|olarak|her|ve|toplam|tablet|film|tb|tab|kapsul|kap|draje|tane|adet|kutu|sise|paket|flakon|ampul|sase|tup|olcek|damla|ml|mg|mcg|g|gr|iu|gun(?:de|luk)?|hafta(?:da|lik)?|ay|sure(?:yle|since)?|boyunca|luzumu?|halinde|gerektiginde|gerekirse)\b|[\d\s!-/:-@[-`{-~•×–—]+/g;

export function hasMedicineName(text: string): boolean {
  return foldTurkish(text).replace(NOT_A_NAME_RE, '').length > 0;
}

/** Kullanım cümlesine ait sözcükler; adın içinde de geçmezler ("ağrı OLURSA 1x1", "bol SU ile"). */
const SENTENCE_WORD_RE =
  /\b(?:sonra(?:si|ki|sinda)?|once(?:si|ki|sinde)?|karnina|karina|birlikte|beraber|bol|su|suyla|bardak|icin|kadar|ilk|olursa|olunca|olarak|oldugunda|oldukca|varsa|gerekirse|gerektiginde|halinde|ihtiyac\w*|luzum\w*|devam|duzenli|surekli|seferinde|seferde|defada|dozda|dozunda|aliniz|alin|alinir|alinacak|alinmali|iciniz|icilir|icilecek|kullan\w*|uygula\w*|yapil\w*|aciklama\w*|yemek\w*|yemeg\w*|kahvalti\w*|ogun\w*|acil|kontrol(?:u|e|ler\w*)|taki[bp]\w*|olcumu\w*|rapor\w*|notu|ilaci|kesici|dusurucu|giderici|gevsetici|sulandirici|altina|icine|uzerine)\b/;

/** Doz cümlesinin bağlaç, sayı, gün, "aç" ve uygulama yeri sözcükleri: ad bunlarla BAŞLAMAZ. */
const NOT_A_NAME_START_RE =
  /^(?:ac|veya|ya|da|de|ila|en|fazla|cok|az|ise|gibi|kez|defa|kere|sefer|saat\w*|dk|dakika|kg|cc|bir|tek|iki|uc|dort|bes|alti|birer|ikiser|ucer|yarim|ceyrek|maksimum|maks|max|azami|ara|arayla|asiri|puf|nefes|fis|pazartesi|sali|carsamba|persembe|cuma|cumartesi|pazar|sag|sol|goze|gozlere|kulaga|burna|cilde|gece|(?:e-)?recete\w*|numara\w*)$/;

/** İlacın formu ve ambalajı. Uzun bir metnin ilaç adı olduğunu gösterir, tek başına ad değildir. */
const FORM_WORDS =
  '(?:film|kapli|enterik|efervesan|sert|yumusak|cigneme|tablet\\w*|tb|ftb|tab|kapsul\\w*|kap|draje|pastil|' +
  'ampul|amp|flakon|kalem|kartus|enjektor\\w*|enjeksiyon\\w*|infuzyon\\w*|sase|poset|tup|krem|pomad|merhem|jel|losyon|sampuan|' +
  'surup|surubu|suspansiyon\\w*|solusyon\\w*|cozelti\\w*|emulsiyon\\w*|damla\\w*|sprey\\w*|spray|inhaler|aerosol|gargara\\w*|flaster|fitil|ovul|' +
  'toz|tozu|granul(?:u|ler)?|cozucu\\w*|oral|goz|kulak|burun)';
const FORM_RE = new RegExp(`\\b${FORM_WORDS}\\b`);
const ALL_FORMS_RE = new RegExp(`\\b${FORM_WORDS}\\b`, 'g');
const STARTS_WITH_FORM_RE = new RegExp(`^\\s*(?:liyofilize\\s+)?${FORM_WORDS}\\b`);

/** Form, birim ve kullanım sözcükleri çıkınca geriye ticari ada benzeyen bir sözcük kalıyor mu? */
function hasBrandWord(folded: string): boolean {
  return /[a-z]{3}/.test(folded.replace(ALL_FORMS_RE, ' ').replace(NOT_A_NAME_RE, ' '));
}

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
export const STRENGTH_RE = /\d\s*(?:mg|mcg|µg|g|gr|ml|meq|(?:m?i)?u)\b|%\s*\d/;
/** Yalnız etken madde miktarı; "40 G" ve "100 ML" ambalaj da olabilir. */
const ACTIVE_STRENGTH_RE = /\d\s*(?:mg|mcg|µg|meq|(?:m?i)?u)\b/;
/** Güç, form ve doz yazmayan parça en çok bu kadar sözcükse ad sayılır; uzunu açıklamadır. */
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
  // Tireli ad bütündür: "DE-NOL"ün "DE"si bağlaç değildir.
  const firstWord = head.match(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*/)?.[0];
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
  const isNameLike = name.trim().split(/\s+/).length <= MAX_BARE_NAME_WORDS || FORM_RE.test(head);
  const looksLikeName = isNameLike && (marker !== 'none' || strengthAt !== -1);
  return hasOwnDose || looksLikeName ? 'doubtful' : undefined;
}

const CLOSED_PARENS_RE = /\([^()]*\)/g;

/** Parantez içini konumları bozmadan boşaltır. */
function blankParens(text: string): string {
  return text.replace(CLOSED_PARENS_RE, m => ' '.repeat(m.length));
}

interface Range {
  start: number;
  end: number;
}

function rangesOf(text: string, pattern: RegExp): Range[] {
  return [...text.matchAll(pattern)].map(m => ({ start: m.index, end: m.index + m[0].length }));
}

export interface MedicineText {
  text: string;
  /** Bölmenin doğruluğundan emin olunamadı; kullanıcı ilacı ve dozu doğrulamalıdır. */
  isDoubtful: boolean;
}

/** Sözcük tireli bir adın devamı mı ("DE-NOL"deki NOL)? "3x1-MAJEZIK"te tire ayırıcıdır. */
function continuesHyphenatedName(folded: string, at: number, nameless: Range[]): boolean {
  if (folded[at - 1] !== '-' || nameless.some(r => r.start < at - 1 && at - 1 <= r.end))
    return false;
  return /(?:^|[^a-z0-9])[a-z][a-z0-9]*$/.test(
    folded.slice(Math.max(0, at - MAX_NAME_REACH), at - 1)
  );
}

/** Dozu yazmayan ilacın ardından gelen metin, gücüyle yazılmış yeni bir ilaç adıyla mı başlıyor? */
function startsNameWithStrength(text: string): boolean {
  const strengthAt = text.search(ACTIVE_STRENGTH_RE);
  return strengthAt !== -1 && hasBrandWord(text.slice(0, strengthAt));
}

/** Ayırıcıdan sonraki parça, not ("INR kontrolu") ya da form değil, ilaç adı mı? */
function isMedicineName(part: string): boolean {
  return (
    startsNameWithStrength(part) ||
    (hasBrandWord(part) && (!SENTENCE_WORD_RE.test(part) || FORM_RE.test(part)))
  );
}

/** Hasta, hekim, kurum ve bildirim metni; hiçbiri ticari ilaç adında geçmez. */
const OTHER_TEXT_RE =
  /^\s*(?:sn|dr|doc|prof|uzm|op)\b|\b(?:sayin|bay|bayan|adi|soyadi|kimlik|protokol|degerli|(?:hasta|hekim|doktor|eczane|eczaci|klinik|poliklinik|merkez|bakanli|universite|randevu|sube|servis|teslim|tesekkur|tercih|dile|bilgi|telefon|tarih|recete|numara)\w*|saglik|tani|tanisi|teshis|tetkik\w*|sonuc\w*|hazirdir|ameliyat\w*|laborat\w*|dahiliye|(?!fizyo)\w+loji(?:si)?|fatura\w*|kargo|bankasi|iletisim|adres\w*|iptal|sgk|medula|sms|tel|\w+m[iu]s(?:tir|tur))\b/;

/** Doz ve güç yazmayan metin, sorulmak üzere listelenecek kadar ilaç adına benziyor mu? */
function isPlausibleName(folded: string): boolean {
  if (!isMedicineName(folded) || OTHER_TEXT_RE.test(folded)) return false;
  const isShort = (folded.match(/[a-z0-9]\S*/g) ?? []).length <= MAX_BARE_NAME_WORDS;
  return isShort || FORM_RE.test(folded) || STRENGTH_RE.test(folded);
}

/** Doz yazmayan metinde adları ayıran işaretler: virgül, "ve", iki yanı boşluklu eğik çizgi, cümle sonu. */
const NAME_SEPARATOR_RE = /,(?![\d%])|\bve\b|\s\/\s|[.;](?=\s)/g;
/** Kısaltmanın noktası ("ENJ. SUSP.", "Dr. Ali") cümle sonu değildir. */
const ENDS_WITH_ABBREVIATION_RE = /(?:^|[^a-z])(?:[a-z]{0,3}|susp|kont|kons|kull|liyo|prof)$/;

function nameSeparatorsOf(names: string): Range[] {
  return rangesOf(names, NAME_SEPARATOR_RE).filter(
    ({ start }) =>
      names[start] !== '.' || !ENDS_WITH_ABBREVIATION_RE.test(names.slice(0, start).trimEnd())
  );
}

/** Ayırıcılarla bölünen metnin parçalarından en az biri ilaç adına benziyor mu? */
export function mayListMedicines(text: string): boolean {
  const names = blankParens(foldTurkish(text));
  const separators = nameSeparatorsOf(names);
  return [{ start: 0, end: 0 }, ...separators].some(({ end }, i) =>
    isPlausibleName(names.slice(end, separators[i]?.start))
  );
}

/** `next`, gücü ya da kullanım yolunu anlatarak `current` ürününü mü sürdürüyor? */
function continuesProduct(current: string, next: string): boolean {
  // "TOZ VE COZUCU …", "90 MG VE 180 MG …", "20 MG / 2.5 ML …"
  if (STARTS_WITH_FORM_RE.test(next) || /^\s*(?:\d+(?![.)]\s|\d)|m[lg]\b)/.test(next)) return true;
  // "150 MG IM/IV ENJ. VE INHALASYON ICIN …": gücü yazılan üründen sonra gücü olmayan açıklama.
  return (
    STRENGTH_RE.test(current) &&
    !startsNameWithStrength(next) &&
    /\b(?:icin|iceren|kullanim\w*)\b/.test(next)
  );
}

/**
 * Hiç doz yazmayan satırı ("PAROL, MAJEZIK ve AUGMENTIN") adlara böler. Etken madde listesi de
 * böyle görünebilir, ama dozu okunamayan her parça zaten kullanıcıya sorulur.
 */
function splitUndosedNames(line: string, folded: string): MedicineText[] {
  const names = blankParens(folded);
  const separators = nameSeparatorsOf(names);
  const texts: string[] = [];
  let from = 0;
  separators.forEach((separator, i) => {
    const next = names.slice(separator.end, separators[i + 1]?.start);
    const current = names.slice(from, separator.start);
    const isNewName = startsNameWithStrength(next) || isPlausibleName(next);
    if (!isNewName || !hasBrandWord(current) || continuesProduct(current, next)) return;
    texts.push(line.slice(from, separator.start));
    from = separator.end;
  });
  texts.push(line.slice(from));
  return texts.map(text => ({ text: text.trim(), isDoubtful: texts.length > 1 }));
}

/**
 * İlaç adı olarak ayrılan metinde birden çok ilaç yazıyor olabilir mi ("PAROL 500 MG, MAJEZIK
 * 100 MG")? Etken madde listesi de aynı görünür; bu yüzden bölünmez, kullanıcıya sorulur.
 */
export function mayNameSeveralMedicines(name: string): boolean {
  const folded = foldTurkish(name).replace(CLOSED_PARENS_RE, ' ');
  // "A 500 MG B 65 MG": iki etken madde miktarının arasında ad var.
  if (folded.split(ACTIVE_STRENGTH_RE).slice(1, -1).some(hasBrandWord)) return true;
  // "MAJEZIK, NEXIUM 40 MG"; virgülden sonra form yazmayan cümle ("INR kontrolu") nottur.
  const [first, ...others] = folded.split(/,(?!\d)/);
  if (hasBrandWord(first) && others.some(isMedicineName)) return true;
  const [left, ...rights] = folded.split(/\s\+\s|\bve\b/);
  return hasBrandWord(left) && rights.some(startsNameWithStrength);
}

/** Satırı, her biri tek ilaca ait parçalara böler. `line` `normalizeInput`'tan geçmiş olmalıdır. */
export function splitMedicines(line: string): MedicineText[] {
  const folded = foldTurkish(line);
  const usages = rangesOf(folded, ALL_USAGE_STARTS_RE);
  if (usages.length === 0) return splitUndosedNames(line, folded);

  // Doz ifadesinin ("3 x 1", "2 sabah") ve parantezin içindeki sözcük yeni bir ad değildir.
  const nameless = [...usages, ...rangesOf(folded, CLOSED_PARENS_RE)];
  // Parantezdeki eşdeğer ad ("DORADO 50 MG (DIKLOTEVA 50 MG)") yeni ilaç değildir.
  const withoutParens = blankParens(folded);
  const pieces: MedicineText[] = [];
  let from = 0;
  let isDoubtful = false;

  for (const m of folded.matchAll(WORD_START_RE)) {
    const at = m.index + m[1].length;
    // Yeni ilaç, öncekinin kullanım bilgisi başladıktan sonra gelebilir. Satırın ilaç listesi
    // olduğu anlaşıldıysa dozu yazmayan ilaçtan sonra da gelebilir; o zaman gücü yazmalıdır.
    const usage = usages.find(u => u.start >= from);
    const isDosed = usage !== undefined && usage.start < at;
    if (!isDosed && pieces.length === 0) {
      if (usage === undefined) break;
      continue;
    }
    if (nameless.some(r => r.start < at && at < r.end)) continue;
    if (continuesHyphenatedName(folded, at, nameless)) continue;

    const nextUsage = usages.find(u => u.start >= at)?.start ?? folded.length;
    if (!isDosed) {
      const reach = withoutParens
        .slice(at, Math.min(nextUsage, at + MAX_NAME_REACH))
        .split(/,(?!\d)/)[0];
      if (!startsNameWithStrength(reach) || !ACTIVE_STRENGTH_RE.test(folded.slice(from, at)))
        continue;
    }

    const marker = readMarker(folded.slice(from, at));
    const found = classifyStart(folded, at, nextUsage, marker.kind);
    if (found === undefined) continue;
    const start = isDosed || found === 'unclear' ? found : 'doubtful';
    if (start === 'unclear') {
      isDoubtful = true;
      continue;
    }
    const cut = at - marker.length;
    pieces.push({
      text: line.slice(from, cut).replace(/(?:[\s,+&]|\bve\b)+$/i, ''),
      isDoubtful: isDoubtful || start === 'doubtful',
    });
    from = cut;
    isDoubtful = start === 'doubtful';
  }
  pieces.push({ text: line.slice(from), isDoubtful });
  return pieces;
}
