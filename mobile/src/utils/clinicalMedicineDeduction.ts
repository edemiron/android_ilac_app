/**
 * clinicalMedicineDeduction.ts — Barkod ve İlaç Adından Akıllı Klinik Çıkarım Motoru
 *
 * Görev:
 * 1. İlaç Formunu otomatik tespit et (Tablet, Kapsül, Şurup, Damla, İğne, vb.)
 * 2. İlaç Dozajını ve miktarını otomatik ayrıştır (500 mg, 1000 mg, 120 mg/5 ml vb.)
 * 3. Günlük kullanım sıklığını (1x, 2x, 3x vb.) ve talimatını (Aç/Tok/Yemekle)
 *    TİTCK / ATC kodları ve farmakolojik heuristiklerle otomatik belirle.
 */

import type { MedicineForm, MedicineInstruction } from '../types';
import { getInitialAutoTimes } from '../hooks/useAddMedicineHelpers';

export interface DeduceMedicineInput {
  name?: string;
  rawDosage?: string;
  titckForm?: string;
  atcCode?: string;
  genericName?: string;
  manufacturer?: string;
  /**
   * Kayıt gömülü TİTCK kataloğundan geldi: form ve doz listeden, ATC koduyla birlikte
   * çıkarılmıştır ve kesindir. Diğer kaynakların form ve dozu yalnız ipucudur.
   */
  fromCatalogue?: boolean;
}

export interface DeduceMedicineResult {
  form: MedicineForm;
  dosage: string;
  dosageAmount: string;
  frequency: number;
  /** Hiçbir klinik kural eşleşmediyse tanımsız: talimat bilinmiyordur. */
  instruction?: MedicineInstruction;
  autoTimes: string[];
  detectedReason?: string;
  badgeText?: string;
}

/**
 * Türkçe karakterleri ve aksanları normalize eder
 */
export function normalizeDeductionText(str?: string): string {
  if (!str) return '';
  return str
    .replace(/İ/g, 'i')
    .replace(/I/g, 'ı')
    .replace(/ı/g, 'i')
    .replace(/Ğ/g, 'g')
    .replace(/ğ/g, 'g')
    .replace(/Ü/g, 'u')
    .replace(/ü/g, 'u')
    .replace(/Ş/g, 's')
    .replace(/ş/g, 's')
    .replace(/Ö/g, 'o')
    .replace(/ö/g, 'o')
    .replace(/Ç/g, 'c')
    .replace(/ç/g, 'c')
    .toLowerCase()
    .trim();
}

/** Metindeki form sözcüğünü bulur; hiçbiri geçmiyorsa tanımsız. */
function matchMedicineForm(text: string): MedicineForm | undefined {
  const textToScan = normalizeDeductionText(text);

  // Önem sırası: Damla ve Sprey, Şurup ve Süspansiyondan önce kontrol edilir
  if (
    textToScan.includes('damla') ||
    /\bdrops?\b/.test(textToScan) ||
    textToScan.includes('oftalmik') ||
    textToScan.includes('goz damlasi') ||
    textToScan.includes('kulak damlasi')
  ) {
    return 'drops';
  }

  if (
    textToScan.includes('inhaler') ||
    textToScan.includes('inhalasyon') ||
    textToScan.includes('inhalation') ||
    textToScan.includes('nebul') ||
    textToScan.includes('nebules') ||
    textToScan.includes('diskus') ||
    textToScan.includes('turbuhaler') ||
    textToScan.includes('aerolizer')
  ) {
    return 'inhaler';
  }

  if (
    textToScan.includes('sprey') ||
    textToScan.includes('spray') ||
    textToScan.includes('nazal') ||
    textToScan.includes('burun spreyi') ||
    textToScan.includes('aerosol')
  ) {
    return 'spray';
  }

  if (
    textToScan.includes('enjeksiyon') ||
    textToScan.includes('ampul') ||
    textToScan.includes('flakon') ||
    /\bigne/.test(textToScan) ||
    textToScan.includes('enjektor') ||
    textToScan.includes('infuzyon') ||
    textToScan.includes('iv/im') ||
    textToScan.includes('kartus')
  ) {
    return 'injection';
  }

  if (
    textToScan.includes('surup') ||
    textToScan.includes('syrup') ||
    textToScan.includes('suspansiyon') ||
    textToScan.includes('eliksir') ||
    textToScan.includes('cozelti') ||
    textToScan.includes('oral cozelti') ||
    textToScan.includes('likit') ||
    textToScan.includes('solusyon')
  ) {
    return 'syrup';
  }

  if (
    textToScan.includes('kapsul') ||
    textToScan.includes('capsule') ||
    textToScan.includes('kaps') ||
    textToScan.includes('caps') ||
    textToScan.includes('pellet')
  ) {
    return 'capsule';
  }

  if (
    textToScan.includes('krem') ||
    textToScan.includes('cream') ||
    textToScan.includes('merhem') ||
    textToScan.includes('pomad') ||
    textToScan.includes('jel') ||
    textToScan.includes('losyon')
  ) {
    return 'cream';
  }

  if (
    textToScan.includes('flaster') ||
    textToScan.includes('bant') ||
    textToScan.includes('transdermal') ||
    textToScan.includes('patch')
  ) {
    return 'patch';
  }

  if (
    textToScan.includes('fitil') ||
    textToScan.includes('supozituvar') ||
    textToScan.includes('suppozituvar') ||
    textToScan.includes('suppository')
  ) {
    return 'suppository';
  }

  if (
    textToScan.includes('sase') ||
    textToScan.includes('toz') ||
    textToScan.includes('granul') ||
    textToScan.includes('powder')
  ) {
    return 'powder';
  }

  if (
    textToScan.includes('tablet') ||
    textToScan.includes('film tablet') ||
    textToScan.includes('efervesan') ||
    textToScan.includes('draje') ||
    textToScan.includes('tb') ||
    textToScan.includes('cozunur') ||
    textToScan.includes('cigneme') ||
    textToScan.includes('dilalti') ||
    textToScan.includes('sublingual')
  ) {
    return 'tablet';
  }

  // En sonda: ortak veri tabanındaki eski kayıtlarda süspansiyonlar yanlışlıkla 'injection'
  // yazılmış; adda başka bir form sözcüğü varsa o kazanır.
  if (textToScan.includes('injection')) {
    return 'injection';
  }

  return undefined;
}

/**
 * İlaç adından veya TİTCK form bilgisinden MedicineForm tespit eder
 */
export function deduceMedicineForm(name?: string, titckForm?: string): MedicineForm {
  // Varsayılan en yaygın form tablet
  return matchMedicineForm(`${titckForm ?? ''} ${name ?? ''}`) ?? 'tablet';
}

const MISSING_FORM = /^(null|undefined|none|unknown|n\/?a|-+|bilinmiyor|belirtilmemis)$/;

/** Bulunan formla çelişen sözcükler: "topikal çözelti" şurup, "içilebilir ampul" iğne değildir. */
const CONTRADICTING_WORDS: Partial<Record<MedicineForm, RegExp>> = {
  syrup: /topikal|cilt|cild|deri|haricen|goz|kulak|burun|rektal|vajinal|tablet/,
  injection: /\boral|agizdan|icilebilir|surup/,
  drops: /merhem|krem|jel/,
  spray: /merhem|krem|jel/,
};

/**
 * Dışarıdan gelen form metnini (yapay zekâ yanıtı, eski kayıt) listedeki bir koda çevirir.
 * Değer yoksa form bilinmiyordur (tanımsız); tanınmayan ya da çelişkili metin tahmin edilmez,
 * "Diğer" olur.
 */
export function normalizeMedicineForm(value: unknown): MedicineForm | undefined {
  const text = typeof value === 'string' ? normalizeDeductionText(value) : '';
  if (!text || MISSING_FORM.test(text)) return undefined;
  if (text.includes('injection')) return 'injection';

  const form = matchMedicineForm(text);
  return form && !CONTRADICTING_WORDS[form]?.test(text) ? form : 'other';
}

/**
 * İlaç adı veya dozaj bilgisinden dozaj metnini ve tek seferlik alım miktarını ayrıştırır
 */
export function deduceDosage(
  name?: string,
  rawDosage?: string,
  form: MedicineForm = 'tablet',
  fromCatalogue = false
): { dosage: string; dosageAmount: string } {
  const combined = `${rawDosage || ''} ${name || ''}`;

  // Yaygın dozaj kalıpları (ör: %1,4 + %0,6, 500 mg, 1000 mg, 120 mg/5 ml, 25 mcg, %0.1, %2, 100 u/ml)
  // "5 gün" 5 gram değildir.
  const dosagePattern =
    /(?:%[0-9.,]+(?:\s*\+\s*%?[0-9.,]+)?|[0-9.,]+%(?:\s*\+\s*[0-9.,]+%)?|\d+(?:[.,]\d+)?\s*(?:mg\/5\s*ml|mg\/ml|mcg|µg|mg|g(?![uü]n)|ml|iu|u\/ml)(?:\s*\+\s*\d+(?:[.,]\d+)?\s*(?:mg|mcg|ml))?)/i;
  // Katalogdaki dozu yeniden taramak onu kırpar ("10/160/25 MG"); boşsa adda da doz yoktur.
  const match = fromCatalogue ? null : combined.match(dosagePattern);

  let detectedDosage = '';
  if (match) {
    detectedDosage = match[0].trim();
  } else if (rawDosage && rawDosage.trim().length > 0) {
    detectedDosage = rawDosage.trim();
  }

  const normCombined = normalizeDeductionText(combined);

  // Form tipine göre akıllı alım miktarı (dosageAmount)
  let dosageAmount = '1';
  if (form === 'syrup') {
    dosageAmount = '5'; // 1 ölçek = 5 ml
  } else if (form === 'drops') {
    dosageAmount = normCombined.includes('tek doz') || normCombined.includes('flakon') ? '1' : '2'; // Tek dozluk flakon ise 1 flakon, şişe ise 2 damla
  } else if (form === 'spray') {
    dosageAmount = '1'; // 1 püskürtme
  } else if (form === 'inhaler') {
    dosageAmount = '1'; // 1 inhalasyon
  } else {
    dosageAmount = '1'; // 1 tablet/kapsül
  }

  // Dozaj metni boşsa varsayılan biçim
  if (!detectedDosage) {
    if (form === 'drops') {
      detectedDosage =
        normCombined.includes('flakon') || normCombined.includes('tek doz')
          ? '1 flakon'
          : `${dosageAmount} damla`;
    } else {
      detectedDosage = `${dosageAmount} ${form === 'tablet' ? 'tablet' : form === 'capsule' ? 'kapsül' : 'doz'}`;
    }
  }

  return {
    dosage: detectedDosage,
    dosageAmount,
  };
}

/** Ticari addaki doz sıklığı kısaltmaları: yalnız günde kaç kez alınacağını söyler. */
const DOSE_FREQUENCY_MARKERS: { pattern: RegExp; frequency: number; reason: string }[] = [
  {
    pattern: /\bbid\b|\bb\.i\.d\.?\b/i,
    frequency: 2,
    reason: 'BID Belirteci (Günde 2 Kez 12 Saatte Bir)',
  },
  {
    pattern: /\btid\b|\bt\.i\.d\.?\b/i,
    frequency: 3,
    reason: 'TID Belirteci (Günde 3 Kez 8 Saatte Bir)',
  },
  {
    pattern: /\bqid\b|\bq\.i\.d\.?\b/i,
    frequency: 4,
    reason: 'QID Belirteci (Günde 4 Kez 6 Saatte Bir)',
  },
];

/**
 * İlaç adı, ATC kodu ve etken madde üzerinden klinik sıklık (frequency) ve kullanım talimatını (instruction) belirler
 */
export function deduceFrequencyAndInstruction(
  name?: string,
  atcCode?: string,
  genericName?: string,
  form: MedicineForm = 'tablet'
): { frequency: number; instruction?: MedicineInstruction; reason: string } {
  const normName = normalizeDeductionText(name);
  const normGeneric = normalizeDeductionText(genericName);
  const normAtc = (atcCode || '').toUpperCase().trim();

  // 1. İlaç Adındaki Belirgin Farmakolojik Kısaltmalar
  // Sıklık kısaltmadan, aç/tok bilgisi (varsa) ilacın kendi kuralından gelir.
  const marker = DOSE_FREQUENCY_MARKERS.find(m => m.pattern.test(name || ''));
  if (marker) {
    const nameWithoutMarker = (name || '').replace(marker.pattern, ' ');
    const { instruction } = deduceFrequencyAndInstruction(
      nameWithoutMarker,
      atcCode,
      genericName,
      form
    );
    return { frequency: marker.frequency, instruction, reason: marker.reason };
  }

  if (
    normName.includes('retard') ||
    normName.includes('mr') ||
    normName.includes('xl') ||
    normName.includes('xr') ||
    normName.includes('chrono') ||
    normName.includes('sr') ||
    normName.includes('uzun salim')
  ) {
    return {
      frequency: 1,
      instruction: 'any_time',
      reason: 'Uzun Salınımlı / Retard Form (Günde 1 Kez)',
    };
  }

  if (normName.includes('gece') || normName.includes('night') || normName.includes('yatarken')) {
    return {
      frequency: 1,
      instruction: 'before_sleep',
      reason: 'Gece / Yatmadan Önce Kullanım',
    };
  }

  if (normName.includes('sabah') || normName.includes('morning')) {
    return {
      frequency: 1,
      instruction: 'before_meal',
      reason: 'Sabah Tek Doz',
    };
  }

  // 2. ATC Kodları & Etken Madde Klinik Kuralları

  // A02B: Proton Pompa İnhibitörleri / Mide Koruyucular (Omeprazol, Lansoprazol, Pantoprazol, Esomeprazol, Rabeprazol)
  if (
    normAtc.startsWith('A02B') ||
    normGeneric.includes('prazol') ||
    normName.includes('nexium') ||
    normName.includes('lansor') ||
    normName.includes('pulcet') ||
    normName.includes('panto') ||
    normName.includes('pantpas') ||
    normName.includes('goprazol')
  ) {
    return {
      frequency: 1,
      instruction: 'before_meal',
      reason: 'Mide Koruyucu / PPI (Sabah Aç Karnına)',
    };
  }

  // H03AA: Tiroid Hormonları (Levotiroksin) — Sabah Aç Karnına
  if (
    normAtc.startsWith('H03AA') ||
    normGeneric.includes('levothyroxine') ||
    normGeneric.includes('levotiroksin') ||
    normName.includes('euthyrox') ||
    normName.includes('levotiron') ||
    normName.includes('tefor')
  ) {
    return {
      frequency: 1,
      instruction: 'before_meal',
      reason: 'Tiroid Hormonu (Sabah Kahvaltıdan 30 dk Önce Aç Karnına)',
    };
  }

  // C10AA: Statinler / Kolesterol (Atorvastatin, Rosuvastatin, Simvastatin)
  if (
    normAtc.startsWith('C10AA') ||
    normGeneric.includes('statin') ||
    normName.includes('lipitor') ||
    normName.includes('ator') ||
    normName.includes('crestor') ||
    normName.includes('rosustar')
  ) {
    return {
      frequency: 1,
      instruction: 'before_sleep',
      reason: 'Kolesterol / Statin (Günde 1 Kez Gece Yatarken)',
    };
  }

  // J01: Sistemik Antibiyotikler (Amoksisilin, Sefuroksim, Azitromisin, Klaritromisin, Siprofloksasin)
  if (
    normAtc.startsWith('J01') ||
    normGeneric.includes('cillin') ||
    normGeneric.includes('amoxicillin') ||
    normGeneric.includes('cef') ||
    normGeneric.includes('mycin') ||
    normName.includes('augmentin') ||
    normName.includes('klamoks') ||
    normName.includes('klacid') ||
    normName.includes('ceftinex')
  ) {
    return {
      frequency: 2,
      instruction: 'after_meal',
      reason: 'Antibiyotik Tedavisi (Günde 2 Kez Yemekle / Tok)',
    };
  }

  // M01A: NSAID Ağrı Kesiciler / Antienflamatuvar (İbuprofen, Naproksen, Diklofenak, Flurbiprofen)
  if (
    normAtc.startsWith('M01A') ||
    normGeneric.includes('ibuprofen') ||
    normGeneric.includes('naproxen') ||
    normGeneric.includes('diclofenac') ||
    normName.includes('apranax') ||
    normName.includes('arveles') ||
    normName.includes('majezik') ||
    normName.includes('voltaren')
  ) {
    return {
      frequency: 2,
      instruction: 'after_meal',
      reason: 'Ağrı Kesici / Mide Koruması İçin Tok Karnına',
    };
  }

  // Parasetamol / Analjezik-Antipiretik
  if (
    normGeneric.includes('paracetamol') ||
    normName.includes('parol') ||
    normName.includes('calpol') ||
    normName.includes('minoset') ||
    normName.includes('tylol')
  ) {
    return {
      frequency: 2,
      instruction: 'after_meal',
      reason: 'Ağrı Kesici / Ateş Düşürücü (Günde 2 Kez Tok)',
    };
  }

  // C07 / C08 / C09: Hipertansiyon & Kalp (Amlodipin, Ramipril, Valsartan, Metoprolol, Bisoprolol)
  if (
    normAtc.startsWith('C07') ||
    normAtc.startsWith('C08') ||
    normAtc.startsWith('C09') ||
    normGeneric.includes('dipine') ||
    normGeneric.includes('pril') ||
    normGeneric.includes('sartan') ||
    normGeneric.includes('lol') ||
    normName.includes('norvasc') ||
    normName.includes('beloc') ||
    normName.includes('concor') ||
    normName.includes('delix')
  ) {
    return {
      frequency: 1,
      instruction: 'any_time',
      reason: 'Hipertansiyon / Kalp İlacı (Günde 1 Kez Sabah)',
    };
  }

  // S01: Oftalmolojik İlaçlar / Göz Damlaları (Yapay Gözyaşı, Glokom vb.)
  if (
    normAtc.startsWith('S01') ||
    normName.includes('goz damlasi') ||
    normName.includes('oftalmik')
  ) {
    return {
      frequency: 2,
      instruction: 'any_time',
      reason: 'Göz Damlası / Oftalmolojik Tedavi (Günde 2 Kez, Fark Etmez)',
    };
  }

  // 3. Form Tabanlı Kurallar
  if (form === 'drops') {
    return {
      frequency: 2,
      instruction: 'any_time',
      reason: 'Göz/Kulak Damlası (Günde 2 Kez)',
    };
  }

  if (form === 'spray') {
    return {
      frequency: 2,
      instruction: 'any_time',
      reason: 'Burun Spreyi (Günde 2 Kez)',
    };
  }

  if (form === 'cream') {
    return {
      frequency: 2,
      instruction: 'any_time',
      reason: 'Topikal Krem / Merhem (Günde 2 Kez)',
    };
  }

  // 4. Eşleşen kural yok: talimat uydurulmaz
  return {
    frequency: 1,
    reason: 'Standart Günlük Kullanım (Günde 1 Kez)',
  };
}

/**
 * Barkod veya ilaç adı girdisinden form, dozaj, sıklık ve saatleri tek seferde çıkaran ana fonksiyon
 */
export function deduceMedicineDetails(input: DeduceMedicineInput): DeduceMedicineResult {
  const form =
    input.fromCatalogue && input.titckForm
      ? (input.titckForm as MedicineForm)
      : deduceMedicineForm(input.name, input.titckForm);
  const { dosage, dosageAmount } = deduceDosage(
    input.name,
    input.rawDosage,
    form,
    input.fromCatalogue
  );
  const { frequency, instruction, reason } = deduceFrequencyAndInstruction(
    input.name,
    input.atcCode,
    input.genericName,
    form
  );

  const autoTimes = getInitialAutoTimes(frequency);

  // Form etiket metni
  const formLabels: Record<MedicineForm, string> = {
    tablet: 'Tablet',
    capsule: 'Kapsül',
    syrup: 'Şurup',
    drops: 'Damla',
    spray: 'Sprey',
    inhaler: 'İnhaler',
    injection: 'İğne',
    cream: 'Krem',
    patch: 'Flaster',
    suppository: 'Fitil',
    powder: 'Saşe',
    other: 'Diğer',
  };

  const instructionLabels: Record<MedicineInstruction, string> = {
    before_meal: 'Aç Karnına',
    after_meal: 'Tok Karnına',
    with_meal: 'Yemekle',
    empty_stomach: 'Aç Karnına',
    before_sleep: 'Gece Yatarken',
    any_time: 'Fark Etmez',
  };

  const formLabel = formLabels[form] || 'Tablet';
  const instructionSuffix = instruction ? ` (${instructionLabels[instruction]})` : '';
  const badgeText = `✨ Barkoddan otomatik tanımlandı: ${formLabel} • ${dosage} • Günde ${frequency}x${instructionSuffix}`;

  return {
    form,
    dosage,
    dosageAmount,
    frequency,
    instruction,
    autoTimes,
    detectedReason: reason,
    badgeText,
  };
}
