/**
 * ereceteDoseReader.ts — Reçete metninde yazan günlük doz sayısını okur.
 *
 * Tek ilke: metindeki bütün doz ifadeleri aynı sayıyı söylüyorsa sayı okunur. Hiç ifade yoksa,
 * ifadeler çelişiyorsa ya da ilaç her gün alınmıyorsa sayı TAHMİN EDİLMEZ; nedeni döner ve
 * çağıran taraf kullanıcıya sorar. Sessizce "günde 1" yazmak hastaya doz kaçırtır.
 *
 * Buradaki bütün kalıplar `foldTurkish` ile katlanmış metin üzerinde çalışır.
 */

/** Uygulamanın desteklediği en yüksek günlük doz sayısı; ötesi OCR gürültüsüdür. */
const MAX_DOSES_PER_DAY = 6;

/**
 * Yapıştırılan metni birleşik (NFC) Türkçe karakterlere çevirir. Sonuç üzerinde `foldTurkish`
 * harf sayısını değiştirmez; katlanmış metindeki konumlar özgün metinde de geçerlidir.
 */
export function normalizeInput(text: string): string {
  return (text || '')
    .normalize('NFC')
    .replace(/\u0307/g, '')
    .trim();
}

/**
 * Küçük harfe çevirip Türkçe aksanlı harfleri ASCII karşılıklarına katlar
 * ("ÖĞLE" ve "OGLE" aynı sonucu verir). `\b` tabanlı kelime sınırı için ASCII gerekir.
 */
export function foldTurkish(text: string): string {
  return (text || '')
    .replace(/İ/g, 'i')
    .replace(/I/g, 'i')
    .toLowerCase()
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ç/g, 'c')
    .replace(/\u0307/g, '')
    .trim();
}

// ─── Sayılar ─────────────────────────────────────────────────────────────────

const ONES: Record<string, number> = {
  bir: 1,
  tek: 1,
  iki: 2,
  uc: 3,
  dort: 4,
  bes: 5,
  alti: 6,
  yedi: 7,
  sekiz: 8,
  dokuz: 9,
};
const TENS: Record<string, number> = {
  on: 10,
  yirmi: 20,
  otuz: 30,
  kirk: 40,
  elli: 50,
  altmis: 60,
  yetmis: 70,
};
const ONES_WORDS = Object.keys(ONES).join('|');
const TENS_WORDS = Object.keys(TENS).join('|');
/** Onluk da yakalanır; yoksa "kırk sekiz saatte bir" 8 saatte bir (günde 3) okunurdu. */
const NUMBER_WORD = `(?:(?:${TENS_WORDS})\\s?)?(?:${ONES_WORDS})|${TENS_WORDS}`;
const NUMBER = `(?:\\d+|${NUMBER_WORD})`;

function toNumber(raw: string): number {
  if (/^\d/.test(raw)) return parseInt(raw, 10);
  const tens = Object.keys(TENS).find(word => raw.startsWith(word));
  const rest = raw.slice(tens?.length ?? 0).trim();
  return (tens ? TENS[tens] : 0) + (ONES[rest] ?? 0);
}

// ─── Doz ifadeleri ───────────────────────────────────────────────────────────

/** "2-3 kez", "6 ila 8 saatte bir", "iki üç kez": iki sayı arasında seçim kullanıcınındır. */
const RANGE_LINK = '\\s*(?:-|–|veya|ila|ya\\s?da)\\s*';
const RANGE_BEFORE_RE = new RegExp(`\\b(?:${NUMBER}${RANGE_LINK}|(?:iki|uc|dort|bes)\\s+)$`);
const RANGE_AFTER_RE = new RegExp(`^${RANGE_LINK}${NUMBER}\\b`);

/**
 * NxM: N günlük doz sayısı, M tek seferdeki adet ("3x1", "2x1,5", "2x1/2"). "3x1,5 gün"deki
 * 5 süredir, ondalık değil.
 */
const NXM_RE = /(\d+)\s*[x*×]\s*(\d+(?:[.,/]\d+(?!\d|\s*(?:[x*×]|gun|hafta|ay\b)))?)/g;
/** Ölçü ve ampul hacmi: "5x5 CM", "5x3 ML AMPUL". */
const NXM_MEASURE_RE = /^\s*(?:cm|mm|ml\s+(?:ampul|flakon))\b/;
/** Kutu içeriği: "2x10 TABLET" (2 blister × 10 tablet). "2x1 TABLET" ise dozdur. */
const NXM_PACK_UNIT_RE = /^\s*(?:film\s+)?(?:tablet|tb|kapsul|draje|ampul|flakon|sase|adet)\b/;
const MIN_PACK_UNITS = 5;

const TIMES_WORD = '(?:kez|defa|kere|sefer|ogun)\\b';
const TIMES_RE = new RegExp(`\\b(${NUMBER})\\s*${TIMES_WORD}`, 'g');

const HOURLY = `(?:saatte\\s*(?:bir\\b|1(?!\\d))(?:\\s*${TIMES_WORD})?|saat(?:lik)?\\s+ara\\w*)`;
const HOURLY_RE = new RegExp(`\\b(${NUMBER})\\s*${HOURLY}`, 'g');

/** "günde 3", "her gün 1 tablet"; "günde 5 ml" ya da "günde 1,5" doz SAYISI değildir. */
const PER_DAY_RE = new RegExp(
  `\\b(?:gunde|gunluk|her\\s?gun)\\s*:?\\s*(${NUMBER})\\b` +
    `(?!\\s*[x*×]|[.,/]\\d|\\s*(?:bucuk|ml|mg|mcg|g|gr|iu|damla|olcek|saat\\w*|gun\\w*|hafta\\w*)\\b)`,
  'g'
);

/** Her gün alınmayan ilaç: "haftada bir", "3 günde bir", "gün aşırı", "ayda 1". */
const NOT_DAILY =
  `haftada\\b|haftalik\\s+${NUMBER}\\b(?!\\s*[x*×])|gun\\s?asiri|gun\\s+ara(?:yla|\\s+ile|likla)` +
  `|(?:ayda|yilda)\\s+(?:bir|\\d)` +
  `|(?:[2-7]|iki|uc|dort|bes|alti|yedi)\\s*gunde\\b|(?:\\d{2}|on|yirmi|otuz)\\s*gunde\\s+(?:bir|1)\\b`;
const NOT_DAILY_RE = new RegExp(`\\b(?:${NOT_DAILY})`);

const BEDTIME = '(?:yatmadan|yatarken|uyumadan)';
const BEDTIME_RE = new RegExp(`\\b(?:gece|${BEDTIME})`);
const DAYTIME_RES = [/\bsabah/, /\bogle/, /\bikindi/];

/**
 * Metinde adı geçen ayrı doz vakti sayısı ("sabah akşam" 2). "Akşam yatmadan" tek vakittir;
 * "sabah, öğle, akşam, yatmadan" ve "akşam ve gece" ise vakitleri tek tek sayar.
 */
export function countDaySlots(folded: string): number {
  const daytime = DAYTIME_RES.filter(re => re.test(folded)).length;
  const evening = /\baksam/.test(folded) ? 1 : 0;
  const gap = daytime > 0 ? '\\s+' : '[\\s,]+';
  const isEveningBedtime = new RegExp(`\\baksam\\w*${gap}(?:gece\\s+)?${BEDTIME}`).test(folded);
  const bedtime = BEDTIME_RE.test(folded) && !isEveningBedtime ? 1 : 0;
  return daytime + evening + bedtime;
}

/** "Günde en fazla 3 kez" üst sınırdır, kullanım planı değil. */
const LIMIT_RE = /\ben\s+(?:fazla|cok)\b/;

/** Uyku öncesi TEK vakitse talimattır; başka vakitlerle birlikteyse yalnız doz saatidir. */
export function isBedtimeInstruction(folded: string): boolean {
  return BEDTIME_RE.test(folded) && countDaySlots(folded) <= 1;
}

/**
 * Serbest satırda doz bilgisinin başladığı yer (ilaç adı burada biter). Dozun hemen önündeki
 * "1 tablet", "ağızdan", "her" ve aralık başlangıcı ("2-3 kez"deki 2) doza dahildir.
 */
export const DOSE_START =
  `\\b(?:agiz(?:dan|\\s+yolu\\w*)\\s+(?:ile\\s+)?)?` +
  `(?:(?:[1-6]|\\d[.,]\\d|1\\/[2-4]|bir|iki|uc|yarim|birer|ikiser)\\s*(?:tablet|tb|tane|adet|kapsul|olcek|damla)\\s+)?` +
  `(?:her\\s+)?(?:(?:\\d{1,2}|${NUMBER_WORD})${RANGE_LINK})?` +
  `(?:\\d+\\s*[x*×]\\s*\\d+(?![\\d.,]*\\s*(?:cm|mm)\\b)|${NUMBER}\\s*${TIMES_WORD}|${NUMBER}\\s*${HOURLY}` +
  `|(?:1\\s*)?gunde\\b|gunluk\\s+${NUMBER}\\b|her\\s?gun\\b|(?:${NUMBER}\\s*)?gun\\s+ara(?:yla|\\s+ile|likla)` +
  `|${NOT_DAILY}|(?:[1-4]\\s+)?(?:sabah|ogle|ikindi|aksam))`;

// ─── Okuma ───────────────────────────────────────────────────────────────────

export interface DailyDoseReading {
  /** Günlük doz sayısı. `problem` doluysa yalnız geçici değerdir, kullanıcı doğrulamalıdır. */
  frequency: number;
  /**
   *  - out_of_range: tek ifade var ama günde 1..6 değil ("12x1", "5 saatte bir")
   *  - unclear: ifade yok, çelişkili, aralık ya da üst sınır ("3x1 … 1x1", "2-3 kez")
   *  - not_daily: ilaç her gün alınmıyor ("haftada bir")
   */
  problem?: 'out_of_range' | 'unclear' | 'not_daily';
  /** Metinde (okunabilsin ya da okunmasın) bir doz ifadesi var mı? */
  isStated: boolean;
  /** Metindeki ilk NxM; M ham değerdir, aralık denetimi çağırana aittir. */
  nxm?: { text: string; unitsPerDose: number };
}

function parseUnits(raw: string): number {
  const [whole, divisor] = raw.replace(',', '.').split('/');
  const value = divisor ? parseFloat(whole) / parseFloat(divisor) : parseFloat(whole);
  return Math.round(value * 100) / 100;
}

function isPackagingNxm(after: string, unitsPerDose: number): boolean {
  return (
    NXM_MEASURE_RE.test(after) || (unitsPerDose >= MIN_PACK_UNITS && NXM_PACK_UNIT_RE.test(after))
  );
}

/** Katlanmış kullanım metninden günlük doz sayısını okur. */
export function readDailyDose(folded: string): DailyDoseReading {
  const counts: number[] = [];
  let hasRange = false;
  const isRangeAt = (start: number) => RANGE_BEFORE_RE.test(folded.slice(0, start));

  const nxms: NonNullable<DailyDoseReading['nxm']>[] = [];
  for (const m of folded.matchAll(NXM_RE)) {
    const unitsPerDose = parseUnits(m[2]);
    const after = folded.slice(m.index + m[0].length);
    if (isPackagingNxm(after, unitsPerDose)) continue;
    nxms.push({ text: m[0], unitsPerDose });
    counts.push(parseInt(m[1], 10));
    hasRange = hasRange || isRangeAt(m.index) || RANGE_AFTER_RE.test(after);
  }

  for (const m of folded.matchAll(HOURLY_RE)) {
    const perDay = 24 / toNumber(m[1]);
    counts.push(Number.isInteger(perDay) ? perDay : 0);
    hasRange = hasRange || isRangeAt(m.index);
  }

  // "8 saatte bir kez"deki "bir kez" ayrı bir sıklık değildir.
  const withoutHourly = folded.replace(HOURLY_RE, m => ' '.repeat(m.length));
  for (const m of withoutHourly.matchAll(TIMES_RE)) {
    counts.push(toNumber(m[1]));
    hasRange = hasRange || isRangeAt(m.index);
  }
  for (const m of withoutHourly.matchAll(PER_DAY_RE)) {
    counts.push(toNumber(m[1]));
    hasRange = hasRange || RANGE_AFTER_RE.test(folded.slice(m.index + m[0].length));
  }

  // Tek vakit ("3x1 sabah") sayıyla yazılan sıklığı ne doğrular ne çürütür.
  const slots = countDaySlots(folded);
  if (slots >= 2 || (slots === 1 && counts.length === 0)) counts.push(slots);

  const isSupported = (n: number) => n >= 1 && n <= MAX_DOSES_PER_DAY;
  const isNotDaily = NOT_DAILY_RE.test(folded);
  const reading: DailyDoseReading = {
    frequency: counts.find(isSupported) ?? 1,
    isStated: isNotDaily || counts.length > 0,
    nxm: nxms[0],
  };

  if (isNotDaily) return { ...reading, frequency: 1, problem: 'not_daily' };
  const isConsistent =
    new Set(counts).size === 1 && new Set(nxms.map(n => n.unitsPerDose)).size <= 1;
  if (!isConsistent || hasRange || LIMIT_RE.test(folded)) return { ...reading, problem: 'unclear' };
  if (!isSupported(counts[0])) return { ...reading, problem: 'out_of_range' };
  return reading;
}

// ─── Tek seferlik miktar ─────────────────────────────────────────────────────

export interface StatedAmount {
  value: number;
  /** Birim yazmıyorsa boş ("sabah 1 akşam 2"). */
  unit: string;
  /** Katlanmış metindeki konum; özgün yazım bununla alınır. */
  start: number;
  end: number;
}

const AMOUNT_WORDS: Record<string, number> = {
  yarim: 0.5,
  yarimsar: 0.5,
  ceyrek: 0.25,
  birer: 1,
  ikiser: 2,
  ucer: 3,
};
const AMOUNT = `(\\d+\\/\\d+|\\d+(?:[.,]\\d+)?|${Object.keys(AMOUNT_WORDS).join('|')}|${NUMBER_WORD})`;
const AMOUNT_WITH_UNIT_RE = new RegExp(
  `\\b${AMOUNT}\\s*(tablet|tb|tane|adet|kapsul|draje|ampul|sase|fitil|ml|olcek|damla|puf)\\b`,
  'g'
);
const SLOT = '(?:sabah|ogle|ikindi|aksam|gece)\\w*';
const AMOUNT_AFTER_SLOT_RE = new RegExp(`\\b${SLOT}\\s+${AMOUNT}\\b(?!\\s*[x*×:.])`, 'g');
const AMOUNT_BEFORE_SLOT_RE = new RegExp(`\\b${AMOUNT}\\s+${SLOT}`, 'g');

/** NxM dışında yazılan tek seferlik miktarlar: "günde 3 kez 2 tablet", "sabah 1 akşam 2". */
export function findStatedAmounts(folded: string): StatedAmount[] {
  const toAmount = (m: RegExpExecArray, unit: string): StatedAmount => ({
    value: AMOUNT_WORDS[m[1]] ?? (/^\d/.test(m[1]) ? parseUnits(m[1]) : toNumber(m[1])),
    unit,
    start: m.index,
    end: m.index + m[0].length,
  });
  // "sabah 08:00 akşam 20.00": saat, miktar değildir.
  const isClock = (m: RegExpExecArray) =>
    /^\d{1,2}\.\d{2}$/.test(m[1]) || folded[m.index - 1] === ':';
  return [
    ...[...folded.matchAll(AMOUNT_WITH_UNIT_RE)].map(m => toAmount(m, m[2])),
    ...[...folded.matchAll(AMOUNT_AFTER_SLOT_RE), ...folded.matchAll(AMOUNT_BEFORE_SLOT_RE)]
      .filter(m => !isClock(m))
      .map(m => toAmount(m, '')),
  ];
}
