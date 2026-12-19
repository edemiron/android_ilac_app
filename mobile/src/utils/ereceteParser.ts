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

/**
 * Küçük harfe çevirip Türkçe aksanlı harfleri ASCII karşılıklarına katlar
 * ("ÖĞLE" ve "OGLE" aynı sonucu verir). `\b` tabanlı kelime sınırı için ASCII gerekir.
 */
function foldTurkish(text: string): string {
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

/**
 * Aç karnına kullanım ifadesi (katlanmış metin üzerinde): "ac", "ac karnina", "aclik",
 * "aclikta", "acken". Kelime sınırı sayesinde "aciklama", "acil", "acik" gibi kelimeler
 * YAKALANMAZ. Eski ' aç' alt dizesi "sabah açlık" gibi yazımları da yakalıyordu; `\bac\b`
 * ise "aclik"i kaçırıp levotiroksin gibi aç karnına ilaçta "Tok" döndürüyordu.
 */
const EMPTY_STOMACH_RE = /\bac(?:lik(?:ta)?|ken)?\b/;

/** Tek seferde alınacak adet (NxM'deki M) için kabul edilen üst sınır; ötesi OCR gürültüsüdür. */
const MAX_UNITS_PER_DOSE = 10;

/**
 * Tıbbi kullanım talimatı metninden (örn: "2x1 Tok", "1x1 Aç", "Günde 1x1.0", "Günde 3 defa")
 * sıklık (frequency) ve talimat (instructions) çıkarır.
 */
export function parseDosageInstruction(text: string): {
  frequency: number;
  instructions: MedicineInstruction;
  dosageText: string;
  /** NxM'deki M (tek seferde alınacak adet). Metinde geçerli bir NxM yoksa tanımsız. */
  dosageAmount?: string;
  /** Reçetedeki ham "NxM" ifadesi (nxmMatch[0]); kullanıcıya not gösterirken kullanılır. */
  nxmText?: string;
  /** NxM'deki M'nin (N geçerliyse) ham değeri; aralık dışı olsa da korunur. */
  rawUnitsPerDose?: number;
  /**
   * NxM sessizce varsayılana düşmüş demektir; kullanıcı dozu doğrulamalıdır:
   *  - frequency_out_of_range: N 1..6 dışında, sıklık varsayılan 1 kaldı
   *  - units_out_of_range: M 0 ya da MAX_UNITS_PER_DOSE üstünde, miktar çıkarılamadı
   */
  doseReviewReason?: 'frequency_out_of_range' | 'units_out_of_range';
} {
  const normalized = foldTurkish(text);

  // 1. Sıklık tespiti (NxM veya NxM.0 formatı veya günde X kez)
  //
  // v1.7.1 KRİTİK ONARIM — koşul sırası düzeltildi. Eskiden
  // `sabah && akşam` kontrolü, `sabah && öğle && akşam` kontrolünden ÖNCE
  // geliyordu. Türkiye'de en yaygın reçete talimatı olan "sabah öğle akşam"
  // ilk dala takılıyor ve günde **2** olarak ayrıştırılıyordu → hasta günde 3
  // yerine 2 alarm alıyor, HER GÜN BİR DOZ KAÇIRIYORDU. ESLint bunu
  // `no-dupe-else-if` ("bu dal asla çalışamaz") olarak işaretliyordu.
  // Kural: daha ÖZEL koşul önce gelir.
  //
  // Metin ASCII'ye katlanmış (foldTurkish) karşılaştırılır: SMS/OCR çıktısı çoğu kez
  // "SABAH OGLE AKSAM" gibi aksansızdır ve aksanlı aramalar bunu 1'e düşürüyordu.
  let frequency = 1;
  let dosageAmount: string | undefined;
  let nxmText: string | undefined;
  let rawUnitsPerDose: number | undefined;
  let doseReviewReason: 'frequency_out_of_range' | 'units_out_of_range' | undefined;
  const nxmMatch = normalized.match(/(\d+)\s*[x*×]\s*(\d+(?:\.\d+)?)/);
  const hasMorning = /\bsabah/.test(normalized);
  const hasNoon = /\bogle/.test(normalized);
  const hasEvening = /\baksam/.test(normalized);
  if (nxmMatch) {
    nxmText = nxmMatch[0];
    const timesPerDay = parseInt(nxmMatch[1], 10);
    if (!isNaN(timesPerDay) && timesPerDay >= 1 && timesPerDay <= 6) {
      frequency = timesPerDay;
      // M yalnız N geçerliyse güvenilir (aksi hâlde metin OCR gürültüsüdür).
      const unitsPerDose = Math.round(parseFloat(nxmMatch[2]) * 100) / 100;
      rawUnitsPerDose = unitsPerDose;
      if (unitsPerDose > 0 && unitsPerDose <= MAX_UNITS_PER_DOSE) {
        dosageAmount = String(unitsPerDose);
      } else {
        // Sessizce klinik varsayılana düşme: çağıran taraf kullanıcıya doğrulatır.
        doseReviewReason = 'units_out_of_range';
      }
    } else {
      doseReviewReason = 'frequency_out_of_range';
    }
  } else if (hasMorning && hasNoon && hasEvening) {
    frequency = 3;
  } else if ((hasMorning && hasEvening) || (hasMorning && hasNoon) || (hasNoon && hasEvening)) {
    frequency = 2;
  } else if (
    normalized.includes('gunde 2') ||
    normalized.includes('2 kez') ||
    normalized.includes('2 defa')
  ) {
    frequency = 2;
  } else if (
    normalized.includes('gunde 3') ||
    normalized.includes('3 kez') ||
    normalized.includes('3 defa')
  ) {
    frequency = 3;
  } else if (
    normalized.includes('gunde 4') ||
    normalized.includes('4 kez') ||
    normalized.includes('4 defa')
  ) {
    frequency = 4;
  }

  // 2. Talimat tespiti (Yatmadan / Aç / Tok / Yemekle)
  let instructions: MedicineInstruction = 'after_meal'; // Varsayılan tok
  if (
    normalized.includes('yatmadan') ||
    normalized.includes('gece') ||
    normalized.includes('uyumadan')
  ) {
    instructions = 'before_sleep';
  } else if (EMPTY_STOMACH_RE.test(normalized)) {
    instructions = 'empty_stomach';
  } else if (normalized.includes('yemekten once') || normalized.includes('once')) {
    instructions = 'before_meal';
  } else if (normalized.includes('yemekle') || normalized.includes('birlikte')) {
    instructions = 'with_meal';
  } else if (normalized.includes('tok') || normalized.includes('yemekten sonra')) {
    instructions = 'after_meal';
  }

  return {
    frequency,
    instructions,
    dosageAmount,
    nxmText,
    rawUnitsPerDose,
    doseReviewReason,
    dosageText: `${frequency}x${dosageAmount ?? '1'} ${
      instructions === 'empty_stomach'
        ? 'Aç'
        : instructions === 'before_meal'
          ? 'Yemekten Önce'
          : instructions === 'before_sleep'
            ? 'Yatmadan Önce'
            : 'Tok'
    }`,
  };
}

/**
 * Kullanıcının yapıştırdığı E-Reçete SMS metnini, reçete kodunu veya QR çıktısını ayrıştırır.
 */
export function parseEReceteInput(input: string): EReceteData | null {
  if (!input || input.trim().length === 0) return null;

  const text = input.trim();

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

  const medicines: EReceteItem[] = [];

  // Metni satırlara ve tire / noktalı virgül parçalarına ayır
  // Örn: "NUMARANIZ: 20W0T04 - ILACLARINIZ: 1 ADET ... - ACIL SIFALAR DILERIZ B002"
  let segments: string[] = [];
  const lines = text.split('\n');
  for (const line of lines) {
    const dashed = line.split(/\s+-\s+|\s*;\s*/);
    segments.push(...dashed);
  }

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
      /(?=\b\d+[.)-]\s+[A-Za-z])|(?:,\s*|\n+)(?=\d+\s*(?:adet|kutu|şişe|sise|paket|flakon)\b)/i;
    const items = trimmed.split(splitRegex);
    for (const sub of items) {
      if (sub.trim()) candidateSegments.push(sub.trim());
    }
  }

  for (const seg of candidateSegments) {
    let clean = seg.replace(/^\s*\d+[.)-]\s*/, '').trim();
    // "2 ADET", "1 KUTU" gibi miktarları temizle
    clean = clean.replace(/^\d+\s*(?:adet|kutu|şişe|sise|paket|flakon)\s+/i, '').trim();

    if (clean.length < 3) continue;

    // Parantez içindeki kullanım dozajını bul: (Gunde 1x1.0), (3x1 Tok), (1x1 Aç)
    // Not: (40 G TUP) veya (10 TABLET) ambalaj bilgisidir, kullanım talimatı değildir.
    const allParens = [...clean.matchAll(/\(([^)]+)\)/g)];
    let dosageDetail = '1x1 Tok';
    let medName = clean;

    const dosageParen = allParens.reverse().find(m => {
      // parseDosageInstruction ASCII'ye katlanmış metinle çalışır; seçim kapısı da aynı
      // metni kullanmalı, yoksa "(SABAH OGLE AKSAM)" / "(SABAH ÖĞLE AKŞAM)" ve "(2×1)" elenir.
      const inner = foldTurkish(m[1]);
      return (
        /\b\d+\s*[x*×]\s*\d+/.test(inner) ||
        /\b(?:sabah|ogle|aksam)/.test(inner) ||
        EMPTY_STOMACH_RE.test(inner) ||
        inner.includes('gunde') ||
        inner.includes('tok') ||
        inner.includes(' kez') ||
        inner.includes(' defa') ||
        inner.includes('yatmadan')
      );
    });

    if (dosageParen) {
      dosageDetail = dosageParen[1].trim();
      medName = clean.replace(dosageParen[0], '').trim();
    } else {
      // "PAROL 500 MG 2x1 Tok" formatı
      const dosageMatch = clean.match(/^(.*?)\s+(\d+\s*[xX*×]\s*\d+.*)$/);
      if (dosageMatch) {
        medName = dosageMatch[1].trim();
        dosageDetail = dosageMatch[2].trim();
      }
    }

    // Ambalaj parantezlerini temizle: "(40 G TUP)", "(10 TABLET)", "(28 KAPSUL)"
    medName = medName
      .replace(
        /\s*\(\s*\d+\s*(?:tablet|kapsül|kapsul|g|gr|ml|tüp|tup|flakon|ampul|doz|saşe|sase)\b[^)]*\)/gi,
        ''
      )
      .trim();

    // İlaç adı temizleme
    medName = medName
      .replace(/^[-*•\d.)]+\s*/, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
    const lowerName = medName.toLowerCase();
    if (
      medName.length >= 3 &&
      !lowerName.includes('reçete') &&
      !lowerName.includes('recete') &&
      !lowerName.includes('numaranız') &&
      !lowerName.includes('numaraniz')
    ) {
      const parsed = parseDosageInstruction(dosageDetail);
      const clinical = deduceMedicineDetails({ name: `${clean} ${medName}` });
      const foldedDetail = foldTurkish(dosageDetail);
      const hasExplicitFoodInSms =
        /\btok|yemekten\s*once|yemekle/.test(foldedDetail) || EMPTY_STOMACH_RE.test(foldedDetail);
      const finalInstruction = hasExplicitFoodInSms
        ? parsed.instructions
        : clinical.instruction || parsed.instructions;

      // NxM'deki M (tek seferdeki adet) reçetede açıkça yazılıdır ("1x2" = dozda 2 tablet).
      // Sıvı/damla formlarında klinik çıkarım ölçü birimini (5 ml, 2 damla) belirler; M orada
      // "adet" değil ölçek sayısı olduğundan yalnız sayılabilir formlarda esas alınır.
      const form = clinical.form || 'tablet';
      const explicitAmount = form === 'syrup' || form === 'drops' ? undefined : parsed.dosageAmount;
      const dosageAmount = explicitAmount ?? (clinical.dosageAmount || '1');
      // Dozaj metni varsayılan ("1 tablet") ise adedi yansıt; güçlü bir dozaj ("500 mg") korunur.
      const dosage =
        explicitAmount !== undefined && /^1 (?:tablet|kapsül|doz)$/.test(clinical.dosage || '')
          ? clinical.dosage.replace(/^1/, explicitAmount)
          : clinical.dosage || parsed.dosageText;

      // NxM değeri kapsam dışı ya da (sıvı formlarda) M tahmini belirsizse kullanıcıya doğrulat.
      const isLiquid = form === 'syrup' || form === 'drops';
      let doseReviewNote: string | undefined;
      if (parsed.doseReviewReason === 'frequency_out_of_range') {
        doseReviewNote = `Reçetedeki "${parsed.nxmText}" ifadesinden günlük doz sayısı okunamadı; günde kaç kez alınacağını kontrol edin.`;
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
      }

      medicines.push({
        name: medName,
        dosage,
        frequency: parsed.frequency || clinical.frequency || 1,
        instructions: finalInstruction,
        form,
        dosageAmount,
        activeIngredients: detectFoodInteractions(medName).length > 0 ? [medName] : [],
        ...(doseReviewNote ? { needsDoseReview: true, doseReviewNote } : {}),
      });
    }
  }

  return {
    recipeNo,
    date: getLocalDateKey(new Date()),
    medicines,
  };
}
