/**
 * ereceteParser.ts — Türkiye E-Reçete & SGK Karekod Ayrıştırıcı Motoru (Sprint 104)
 *
 * Sağlık Bakanlığı, SGK ve Hastane e-Reçete SMS/QR/Metin formatlarını
 * anında ayrıştırarak otomatik ilaç listesi ve zamanlama planı oluşturur.
 */

import { EReceteData, EReceteItem, MedicineInstruction } from '../types';
import { detectFoodInteractions } from './clinicalSafetyEngine';
import { getLocalDateKey } from '../domain/doseLog';
import { deduceMedicineDetails } from './clinicalMedicineDeduction';
import {
  DOSE_START,
  findStatedAmounts,
  foldTurkish,
  isBedtimeInstruction,
  normalizeInput,
  readDailyDose,
  StatedAmount,
} from './ereceteDoseReader';

/**
 * Aç karnına kullanım ifadesi (katlanmış metin üzerinde): "ac", "ac karnina", "aclik",
 * "aclikta", "acken". Kelime sınırı sayesinde "aciklama", "acil", "acik" gibi kelimeler
 * YAKALANMAZ. Eski ' aç' alt dizesi "sabah açlık" gibi yazımları da yakalıyordu; `\bac\b`
 * ise "aclik"i kaçırıp levotiroksin gibi aç karnına ilaçta "Tok" döndürüyordu.
 */
const EMPTY_STOMACH_RE = /\bac(?:lik(?:ta)?|ken)?\b/;

/** Tok karnına kullanım ifadesi; kelime sınırı "ketokonazol", "tokoferol" gibi adları eler. */
const FULL_STOMACH_RE = /\btok(?:ken)?\b/;

/**
 * İlaç adını da içeren serbest satırda talimat ifadesinin başlangıcı. Tek başına "ac" burada
 * SAYILMAZ: "BENZAC AC" gibi ticari adlarda geçer. Tek başına "gece" de öyle ("THERAFLU GECE").
 */
const INSTRUCTION_PHRASE_RE =
  /\b(?:tok(?:ken)?\b|ac(?:\s+kar[ni]|lik(?:ta)?\b|ken\b)|yemek(?:ten|lerden|le)\b|yemek\s+(?:once|sonra)|(?:gece\s+)?(?:yatmadan|yatarken|uyumadan)\b)/;

/** Satırda ilaç adının bitip kullanım bilgisinin (doz, vakit, talimat, "Kullanım:") başladığı yer. */
const USAGE_START_RE = new RegExp(
  `${DOSE_START}|${INSTRUCTION_PHRASE_RE.source}|\\b(?:kullanim\\w*(?:\\s+sekli)?|doz\\w*|talimat\\w*)\\s*:`
);

/**
 * Katlanmış metinde AÇIKÇA yazan kullanım talimatı; yazmıyorsa `undefined`.
 * Eksik talimat tahminle doldurulmaz: hasta onu hekimin yazdığı talimat sanır.
 */
function findExplicitInstruction(normalized: string): MedicineInstruction | undefined {
  if (isBedtimeInstruction(normalized)) return 'before_sleep';
  // Buraya kalan "yatmadan önce" yalnız doz saatidir; "önce"si "yemekten önce" sanılmasın.
  const text = normalized.replace(/\b(?:yatmadan|uyumadan)\s+once\b/g, ' ');
  const isEmptyStomach = EMPTY_STOMACH_RE.test(text);
  // "Aç veya tok", "sabah aç akşam tok": tek talimata indirgenemez, seçim kullanıcınındır.
  if (isEmptyStomach && FULL_STOMACH_RE.test(text)) return undefined;
  if (isEmptyStomach) return 'empty_stomach';
  if (text.includes('once')) return 'before_meal';
  if (/\byemekle\b/.test(text)) return 'with_meal';
  if (FULL_STOMACH_RE.test(text) || /\byemek(?:ten|lerden)?\s+sonra/.test(text)) {
    return 'after_meal';
  }
  return undefined;
}

/** İlaç adıyla aynı satırda yazan talimatı bulur ("PAROL 500 MG tok karnına"). */
export function findInstructionInLine(line: string): MedicineInstruction | undefined {
  const folded = foldTurkish(line);
  const start = folded.search(INSTRUCTION_PHRASE_RE);
  return start === -1 ? undefined : findExplicitInstruction(folded.slice(start));
}

const INSTRUCTION_SUFFIX: Record<MedicineInstruction, string> = {
  empty_stomach: ' Aç',
  before_meal: ' Yemekten Önce',
  before_sleep: ' Yatmadan Önce',
  with_meal: ' Yemekle',
  after_meal: ' Tok',
  any_time: '',
};

/** Tek seferde alınacak adet (NxM'deki M) için kabul edilen üst sınır; ötesi OCR gürültüsüdür. */
const MAX_UNITS_PER_DOSE = 10;

/**
 * Doz metinden kesin okunamadı; kullanıcı doğrulamalıdır:
 *  - frequency_out_of_range: günlük doz sayısı 1..6 dışında, sıklık varsayılan 1 kaldı
 *  - frequency_unclear: günlük doz sayısı yazmıyor, çelişkili ya da aralık ("2-3 kez")
 *  - not_daily: ilaç her gün alınmıyor ("haftada bir")
 *  - units_out_of_range: M 0 ya da MAX_UNITS_PER_DOSE üstünde, miktar çıkarılamadı
 */
type DoseReviewReason =
  | 'frequency_out_of_range'
  | 'frequency_unclear'
  | 'not_daily'
  | 'units_out_of_range';

const FREQUENCY_REVIEW_REASON = {
  out_of_range: 'frequency_out_of_range',
  unclear: 'frequency_unclear',
  not_daily: 'not_daily',
} as const;

interface ParsedDosage {
  /** Günlük doz sayısı; `doseReviewReason` sıklıkla ilgiliyse yalnız geçici değerdir. */
  frequency: number;
  /** Metinde açıkça yazan talimat; yazmıyorsa tanımsız. */
  instructions?: MedicineInstruction;
  dosageText: string;
  /** NxM'deki M (tek seferde alınacak adet). Metinde geçerli bir NxM yoksa tanımsız. */
  dosageAmount?: string;
  /** Reçetedeki ham "NxM" ifadesi; kullanıcıya not gösterirken kullanılır. */
  nxmText?: string;
  /** NxM'deki M'nin (N geçerliyse) ham değeri; aralık dışı olsa da korunur. */
  rawUnitsPerDose?: number;
  /** NxM yoksa ayrıca yazılmış tek seferlik miktarlar ("günde 3 kez 2 tablet"). */
  statedAmounts: StatedAmount[];
  doseReviewReason?: DoseReviewReason;
}

/**
 * Tıbbi kullanım talimatı metninden (örn: "2x1 Tok", "1x1 Aç", "Günde 1x1.0", "Günde 3 defa")
 * sıklık (frequency) ve talimat (instructions) çıkarır.
 */
export function parseDosageInstruction(text: string): ParsedDosage {
  const normalized = foldTurkish(normalizeInput(text));
  const { frequency, problem, nxm } = readDailyDose(normalized);

  // M yalnız N geçerliyse güvenilir (aksi hâlde metin OCR gürültüsüdür).
  const rawUnitsPerDose = problem === 'out_of_range' ? undefined : nxm?.unitsPerDose;
  const dosageAmount =
    rawUnitsPerDose !== undefined && rawUnitsPerDose > 0 && rawUnitsPerDose <= MAX_UNITS_PER_DOSE
      ? String(rawUnitsPerDose)
      : undefined;

  let doseReviewReason: DoseReviewReason | undefined;
  if (problem) doseReviewReason = FREQUENCY_REVIEW_REASON[problem];
  else if (nxm && dosageAmount === undefined) doseReviewReason = 'units_out_of_range';

  const instructions = findExplicitInstruction(normalized);

  return {
    frequency,
    instructions,
    dosageAmount,
    nxmText: nxm?.text,
    rawUnitsPerDose,
    statedAmounts: nxm ? [] : findStatedAmounts(normalized),
    doseReviewReason,
    dosageText: `${frequency}x${dosageAmount ?? '1'}${
      instructions ? INSTRUCTION_SUFFIX[instructions] : ''
    }`,
  };
}

/** Satır başındaki liste numarası ("1. PAROL"); "2.5 ml" ve "2-3 kez" numara değildir. */
const LIST_NUMBER_RE = /^\s*\d+[.)-](?!\d)\s*/;
/** Satır başındaki kutu miktarı ("2 ADET PAROL"). */
const QUANTITY_RE = /^\d+\s*(?:adet|kutu|şişe|sise|paket|flakon)\s+/i;

/** Tek başına ilaç adı sayılmayanlar: birim, form, süre, kullanım yolu, rakam ve noktalama. */
const NOT_A_NAME_RE =
  /\b(?:kullanim\w*|sekli|doz(?:u|aj|aji)?|talimat\w*|not|agiz(?:dan)?|oral|yolu(?:yla)?|ile|olarak|her|ve|toplam|tablet|film|tb|tab|kapsul|kap|draje|tane|adet|kutu|sise|paket|flakon|ampul|sase|tup|olcek|damla|ml|mg|mcg|g|gr|iu|gun(?:de|luk)?|hafta(?:da|lik)?|ay|sure(?:yle|since)?|boyunca|luzumu?|halinde|gerektiginde|gerekirse)\b|[\d\s!-/:-@[-`{-~•×–—]+/g;

function hasMedicineName(text: string): boolean {
  return foldTurkish(text).replace(NOT_A_NAME_RE, '').length > 0;
}

/**
 * Metni ayırıcılardan böler. Parantez içi ("(3x1 - Tok)", "(3 x 1) tok") ve doz ifadesinin
 * ortası ("3 x 1. Tok", "6 - 8 saatte bir") bölünmez: oradaki "1)" ya da "-" ayırıcı değildir.
 */
function splitOutsideDose(text: string, separator: RegExp): string[] {
  const parts: string[] = [];
  let from = 0;
  for (const m of text.matchAll(separator)) {
    const before = text.slice(0, m.index);
    const after = text.slice(m.index);
    const inParens = before.lastIndexOf('(') > before.lastIndexOf(')') && /^[^(]*\)/.test(after);
    const inNxm = /\d(?:\s*[x*×]\s*|\.)$/i.test(before);
    const inRange =
      /(?:^|\s)\d{1,2}$/.test(before) &&
      /^\s+-\s+\d{1,2}\s*(?:kez|defa|kere|saat|[x*×])/i.test(after);
    if (inParens || inNxm || inRange) continue;
    parts.push(text.slice(from, m.index));
    from = m.index + m[0].length;
  }
  parts.push(text.slice(from));
  return parts;
}

/**
 * Satırı ilaç adı ve kullanım bilgisi olarak ayırır. Kullanım bilgisi birden çok parantezde
 * ("(3x1) (Tok)") ya da parantezsiz ("günde 3 kez tok") yazılabilir; hepsi birlikte toplanır.
 * Ambalaj parantezi ("(40 G TUP)") kullanım bilgisi değildir, ad tarafında kalır.
 */
function splitNameAndUsage(line: string): { name: string; usage: string } {
  const usage: string[] = [];
  const outsideParens = line
    .replace(/\(([^)]+)\)/g, (paren: string, inner: string) => {
      const folded = foldTurkish(inner);
      if (!USAGE_START_RE.test(folded) && !EMPTY_STOMACH_RE.test(folded)) return paren;
      usage.push(inner.trim());
      return ' ';
    })
    .trim();

  const start = foldTurkish(outsideParens).search(USAGE_START_RE);
  if (start === -1) return { name: outsideParens, usage: usage.join(' ') };
  usage.push(outsideParens.slice(start).trim());
  return { name: outsideParens.slice(0, start), usage: usage.join(' ') };
}

/** Reçetedeki bir ilaç; adın altındaki satırlarda yazan bilgiler de buraya eklenir. */
interface PrescriptionEntry {
  name: string;
  usage: string;
  /** İlaca ait bütün metin (form ve güç çıkarımı için). */
  text: string;
}

/** Yazan miktar, kaydedilecek miktarla aynı mı? Şurupta "1 ölçek" varsayılan 5 ml'dir. */
function isRecordedAmount(stated: StatedAmount, form: string, dosageAmount: string): boolean {
  if (form === 'syrup' && stated.unit !== 'ml') return stated.value === 1;
  return stated.value === Number(dosageAmount);
}

function toEReceteItem({ name, usage, text }: PrescriptionEntry): EReceteItem {
  const parsed = parseDosageInstruction(usage);
  // `clinical.instruction` ve `clinical.frequency` (ada göre tahmin) bilerek kullanılmaz.
  const clinical = deduceMedicineDetails({ name: `${text} ${name}` });

  // NxM'deki M (tek seferdeki adet) reçetede açıkça yazılıdır ("1x2" = dozda 2 tablet).
  // Sıvı/damla formlarında klinik çıkarım ölçü birimini (5 ml, 2 damla) belirler; M orada
  // "adet" değil ölçek sayısı olduğundan yalnız sayılabilir formlarda esas alınır.
  const form = clinical.form || 'tablet';
  const isLiquid = form === 'syrup' || form === 'drops';
  const explicitAmount = isLiquid ? undefined : parsed.dosageAmount;
  const dosageAmount = explicitAmount ?? (clinical.dosageAmount || '1');
  // Dozaj metni varsayılan ("1 tablet") ise adedi yansıt; güçlü bir dozaj ("500 mg") korunur.
  const dosage =
    explicitAmount !== undefined && /^1 (?:tablet|kapsül|doz)$/.test(clinical.dosage || '')
      ? clinical.dosage.replace(/^1/, explicitAmount)
      : clinical.dosage || parsed.dosageText;

  // Doz kesin okunamadıysa sessiz varsayılan yerine kullanıcıya doğrulat.
  const unrecordedAmount = parsed.statedAmounts.find(a => !isRecordedAmount(a, form, dosageAmount));
  let doseReviewNote: string | undefined;
  if (parsed.doseReviewReason === 'not_daily') {
    doseReviewNote = `Reçetede "${usage}" yazıyor; bu ilaç her gün alınmıyor olabilir. Hangi günlerde ve günde kaç kez alınacağını kontrol edin.`;
  } else if (
    parsed.doseReviewReason === 'frequency_out_of_range' ||
    parsed.doseReviewReason === 'frequency_unclear'
  ) {
    const quote =
      parsed.doseReviewReason === 'frequency_out_of_range' ? (parsed.nxmText ?? usage) : usage;
    doseReviewNote = `${
      quote ? `Reçetedeki "${quote}" ifadesinden` : 'Reçeteden'
    } günlük doz sayısı okunamadı; günde kaç kez alınacağını kontrol edin.`;
  } else if (
    isLiquid &&
    parsed.rawUnitsPerDose !== undefined &&
    (form === 'syrup'
      ? parsed.rawUnitsPerDose !== 1
      : String(parsed.rawUnitsPerDose) !== clinical.dosageAmount)
  ) {
    doseReviewNote = `Reçetede "${parsed.nxmText}" yazıyor; tek seferde alınacak miktarı (${
      form === 'syrup' ? 'ml/ölçek' : 'damla'
    }) kontrol edin.`;
  } else if (!isLiquid && parsed.doseReviewReason === 'units_out_of_range') {
    doseReviewNote = `Reçetede "${parsed.nxmText}" yazıyor; tek seferde kaç adet alınacağını kontrol edin.`;
  } else if (unrecordedAmount) {
    const quote = normalizeInput(usage).slice(unrecordedAmount.start, unrecordedAmount.end);
    doseReviewNote = `Reçetede "${quote}" yazıyor; tek seferde alınacak miktarı kontrol edin.`;
  }

  return {
    name,
    dosage,
    frequency: parsed.frequency,
    instructions: parsed.instructions,
    form,
    dosageAmount,
    activeIngredients: detectFoodInteractions(name).length > 0 ? [name] : [],
    ...(doseReviewNote ? { needsDoseReview: true, doseReviewNote } : {}),
  };
}

/**
 * Kullanıcının yapıştırdığı E-Reçete SMS metnini, reçete kodunu veya QR çıktısını ayrıştırır.
 */
export function parseEReceteInput(input: string): EReceteData | null {
  if (!input || input.trim().length === 0) return null;

  const text = normalizeInput(input);

  // 1. Durum: Sadece 5-9 haneli E-Reçete Kodu girilmişse (Örn: "AB12CD", "20W0T04" veya "9K8L7M")
  const singleCodeMatch = text.match(/^[A-Za-z0-9]{5,9}$/);
  if (singleCodeMatch) {
    return {
      recipeNo: text.toUpperCase(),
      date: getLocalDateKey(new Date()),
      medicines: [],
    };
  }

  // 2. Durum: Reçete Kodu Çıkarımı
  // Formatlar:
  // - "E-RECETE NUMARANIZ: 2QJQRFP"
  // - "NUMARANIZ: 20W0T04"
  // - "9AB87C nolu e-receteniz"
  // - "RECETE NO: 20W0T04"
  // - "E-RECETE KODU: 20W0T04"
  let recipeNo = 'E-RECETE';

  const RESERVED_WORDS = new Set([
    'NUMARANIZ',
    'NUMARASIZ',
    'NUMARASI',
    'RECETENIZ',
    'RECETESI',
    'TARIHLI',
    'ILACLARINIZ',
    'ILACLAR',
  ]);

  const suffixRecipeMatch = text.match(
    /(?:e-?reçete\s*(?:numaranız|numarası|kodu|no)|e-?recete\s*(?:numaraniz|numarasi|kodu|no)|reçete\s*numaranız|recete\s*numaraniz|numaranız|numaraniz|reçete\s*(?:no|kodu)|recete\s*(?:no|kodu)|takip\s*no|kod)[:\s#-]+([A-Za-z0-9]{5,10})/i
  );
  const prefixRecipeMatch = text.match(
    /([A-Za-z0-9]{5,10})\s*(?:nolu|numaralı|no'lu)\s*(?:e-reçete|e-recete|reçete|recete)/i
  );

  if (suffixRecipeMatch && !RESERVED_WORDS.has(suffixRecipeMatch[1].toUpperCase())) {
    recipeNo = suffixRecipeMatch[1].toUpperCase();
  } else if (prefixRecipeMatch && !RESERVED_WORDS.has(prefixRecipeMatch[1].toUpperCase())) {
    recipeNo = prefixRecipeMatch[1].toUpperCase();
  } else {
    const directMatch = text.match(/numaran[ıi]z\s*:\s*([A-Za-z0-9]{5,10})/i);
    if (directMatch && !RESERVED_WORDS.has(directMatch[1].toUpperCase())) {
      recipeNo = directMatch[1].toUpperCase();
    }
  }

  // Metni satırlara ve tire / noktalı virgül parçalarına ayır
  // Örn: "NUMARANIZ: 20W0T04 - ILACLARINIZ: 1 ADET ... - ACIL SIFALAR DILERIZ B002"
  const segments = text.split('\n').flatMap(line => splitOutsideDose(line, /\s+-\s+|\s*;\s*/g));

  const candidateSegments: string[] = [];
  for (const seg of segments) {
    let trimmed = seg.trim();
    if (!trimmed) continue;

    const lower = trimmed.toLowerCase();
    if (
      lower.includes('geçmiş olsun') ||
      lower.includes('gecmis olsun') ||
      lower.includes('acil şifalar') ||
      lower.includes('acil sifalar') ||
      lower.includes('dileriz') ||
      lower.includes('mersis') ||
      lower.match(/^[bB]\d{3}$/) ||
      (lower.startsWith('sn.') && !lower.includes('adet')) ||
      (lower.startsWith('numaranız') && !lower.includes('adet')) ||
      (lower.startsWith('numaraniz') && !lower.includes('adet'))
    ) {
      continue;
    }

    // "ILACLARINIZ:" veya "İLAÇLARINIZ:" ön ekini temizle
    trimmed = trimmed.replace(/^(?:ilaclariniz|ilaçlarınız|ilaçlar|ilaclar)[:\s]+/i, '').trim();

    // İlaçları ayrıştır:
    // 1. Numaralandırılmış liste: "1. PAROL 2. MAJEZIK"
    // 2. Miktar bazlı liste (virgül veya yeni satır ile ayrılmış): ", 1 ADET NIMES... , 2 KUTU..."
    const splitRegex =
      /(?=\b\d+[.)-]\s+[A-Za-z])|(?:,\s*|\n+)(?=\d+\s*(?:adet|kutu|şişe|sise|paket|flakon)\b)/gi;
    const items = splitOutsideDose(trimmed, splitRegex);
    for (const sub of items) {
      if (sub.trim()) candidateSegments.push(sub.trim());
    }
  }

  const entries: PrescriptionEntry[] = [];
  for (const seg of candidateSegments) {
    const line = seg.replace(LIST_NUMBER_RE, '').trim();
    const { name, usage } = splitNameAndUsage(line);

    // Adı olmayan satır ("3x1 Tok", "500 MG TABLET") üstündeki ilaca aittir.
    if (!hasMedicineName(name)) {
      const owner = entries[entries.length - 1];
      if (owner) {
        // Doz satırının başındaki miktar ("10 ml günde 3 kez") da kullanım bilgisidir.
        if (usage)
          owner.usage = `${owner.usage} ${name.replace(/^[\s•*.,:;–-]+/, '')} ${usage}`.trim();
        owner.text += ` ${line}`;
      }
      continue;
    }

    // Kutu miktarını ve ambalaj parantezlerini temizle: "(40 G TUP)", "(10 TABLET)", "(28 KAPSUL)"
    const medName = name
      .replace(QUANTITY_RE, '')
      .replace(
        /\s*\(\s*\d+\s*(?:tablet|kapsül|kapsul|g|gr|ml|tüp|tup|flakon|ampul|doz|saşe|sase)\b[^)]*\)/gi,
        ''
      )
      .trim()
      .replace(/^[-*•\d.)]+\s*/, '')
      .replace(/[\s,:;(–-]+$/, '')
      .replace(/\s{2,}/g, ' ');
    const lowerName = medName.toLowerCase();
    if (
      medName.length >= 3 &&
      !lowerName.includes('reçete') &&
      !lowerName.includes('recete') &&
      !lowerName.includes('numaranız') &&
      !lowerName.includes('numaraniz')
    ) {
      entries.push({ name: medName, usage, text: line.replace(QUANTITY_RE, '') });
    }
  }

  return {
    recipeNo,
    date: getLocalDateKey(new Date()),
    medicines: entries.map(toEReceteItem),
  };
}
