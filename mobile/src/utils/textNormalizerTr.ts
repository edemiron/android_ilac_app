/**
 * Turkish Medical Text Normalizer for TTS (Android Text-to-Speech)
 *
 * TİTCK standartları ve klinik literatüre uygun olarak; ilaç adları,
 * birimleri (mg, ml, tb), kesirli dozlar ve kullanım talimatlarını
 * ses motorunun harf hecelemeden (örn. "me ge", "te be" yerine
 * "miligram", "tablet") anlaşılır ve pürüzsüz Türkçe okumasını sağlar.
 */

import { MedicineInstruction } from '../types';

// Sayı okunuş haritaları (0 - 999.999)
const ONES: Record<number, string> = {
  0: 'sıfır',
  1: 'bir',
  2: 'iki',
  3: 'üç',
  4: 'dört',
  5: 'beş',
  6: 'altı',
  7: 'yedi',
  8: 'sekiz',
  9: 'dokuz',
};

const TENS: Record<number, string> = {
  10: 'on',
  20: 'yirmi',
  30: 'otuz',
  40: 'kırk',
  50: 'elli',
  60: 'altmış',
  70: 'yetmiş',
  80: 'seksen',
  90: 'doksan',
};

/**
 * Pozitif bir tam sayıyı Türkçe metne çevirir (0 - 999999)
 */
export function numberToTurkishWords(num: number): string {
  if (isNaN(num)) return '';
  if (num === 0) return ONES[0];
  if (num < 0) return `eksi ${numberToTurkishWords(Math.abs(num))}`;

  const words: string[] = [];

  // Binler basamağı
  if (num >= 1000) {
    const thousands = Math.floor(num / 1000);
    num %= 1000;
    if (thousands === 1) {
      words.push('bin');
    } else {
      words.push(`${numberToTurkishWords(thousands)} bin`);
    }
  }

  // Yüzler basamağı
  if (num >= 100) {
    const hundreds = Math.floor(num / 100);
    num %= 100;
    if (hundreds === 1) {
      words.push('yüz');
    } else {
      words.push(`${ONES[hundreds]} yüz`);
    }
  }

  // Onlar basamağı
  if (num >= 10) {
    const tens = Math.floor(num / 10) * 10;
    num %= 10;
    words.push(TENS[tens]);
  }

  // Birler basamağı
  if (num > 0) {
    words.push(ONES[num]);
  }

  return words.join(' ');
}

/**
 * Ondalık veya kesirli sayıları Türkçe okunuşa çevirir (örn: 0.5 -> "yarım", 1.5 -> "bir buçuk")
 */
export function normalizeDecimalNumber(valStr: string): string {
  const clean = valStr.replace(',', '.');
  const num = parseFloat(clean);
  if (isNaN(num)) return valStr;

  if (num === 0.5 || valStr === '1/2') return 'yarım';
  if (num === 0.25 || valStr === '1/4') return 'çeyrek';
  if (num === 0.75 || valStr === '3/4') return 'üç çeyrek';
  if (num === 1.5) return 'bir buçuk';
  if (num === 2.5) return 'iki buçuk';

  if (Number.isInteger(num)) {
    return numberToTurkishWords(num);
  }

  const [intPart, decPart] = clean.split('.');
  const intWords = numberToTurkishWords(parseInt(intPart, 10));
  const decWords = numberToTurkishWords(parseInt(decPart, 10));
  return `${intWords} virgül ${decWords}`;
}

/**
 * Tıbbi birimlerin Türkçe okunuş sözlüğü
 */
const MEDICAL_UNITS_TR: Record<string, string> = {
  mg: 'miligram',
  miligram: 'miligram',
  mcg: 'mikrogram',
  ug: 'mikrogram',
  µg: 'mikrogram',
  mikrogram: 'mikrogram',
  g: 'gram',
  gr: 'gram',
  gram: 'gram',
  ml: 'mililitre',
  mililitre: 'mililitre',
  l: 'litre',
  lt: 'litre',
  litre: 'litre',
  iu: 'ünite',
  ünite: 'ünite',
  unite: 'ünite',
  tb: 'tablet',
  tab: 'tablet',
  tablet: 'tablet',
  kap: 'kapsül',
  kapsül: 'kapsül',
  kapsul: 'kapsül',
  damla: 'damla',
  ölçek: 'ölçek',
  olcek: 'ölçek',
  puf: 'puf',
  saşe: 'saşe',
  sase: 'saşe',
  ampul: 'ampul',
  flakon: 'flakon',
  tüp: 'tüp',
  tup: 'tüp',
  yama: 'yama',
  adet: 'adet',
};

/**
 * Dozaj metnini fonetik Türkçe metne dönüştürür
 * Örnekler:
 * - "500 mg" -> "beş yüz miligram"
 * - "1/2 tb" -> "yarım tablet"
 * - "1.5 ölçek" -> "bir buçuk ölçek"
 * - "1x1" -> "günde bir defa"
 */
export function normalizeDosageTr(dosage: string): string {
  if (!dosage || typeof dosage !== 'string') return '';

  let normalized = dosage.trim();

  // 1x1, 2x1, 1x2 gibi doz kullanım kalıpları
  normalized = normalized.replace(/\b(\d+)\s*x\s*(\d+)\b/gi, (_, perDay, count) => {
    const d = parseInt(perDay, 10);
    const c = parseInt(count, 10);
    if (d === 1 && c === 1) return 'günde bir defa';
    if (d === 2 && c === 1) return 'günde iki defa';
    if (d === 3 && c === 1) return 'günde üç defa';
    if (d === 1 && c === 2) return 'günde bir defa iki adet';
    return `günde ${numberToTurkishWords(d)} defa ${numberToTurkishWords(c)} adet`;
  });

  // Kesir + Birim kalıpları (örn: "1/2 tb" -> "yarım tablet")
  normalized = normalized.replace(
    /\b(\d+\/\d+)\s*([a-zA-ZçğıöşüÇĞİÖŞÜµ]+)/g,
    (_, fracStr, unitStr) => {
      const lowerUnit = unitStr.toLowerCase();
      const unitPronounced = MEDICAL_UNITS_TR[lowerUnit] || unitStr;
      const fracPronounced = normalizeDecimalNumber(fracStr);
      return `${fracPronounced} ${unitPronounced}`;
    }
  );

  // Kesirler: 1/2 -> yarım, 1/4 -> çeyrek, 3/4 -> üç çeyrek
  normalized = normalized.replace(/\b1\/2\b/g, 'yarım');
  normalized = normalized.replace(/\b1\/4\b/g, 'çeyrek');
  normalized = normalized.replace(/\b3\/4\b/g, 'üç çeyrek');

  // Sayı + Birim kalıpları (örn: "500mg", "500 mg", "1.5 ölçek")
  normalized = normalized.replace(
    /\b(\d+(?:[.,]\d+)?)\s*([a-zA-ZçğıöşüÇĞİÖŞÜµ]+)/g,
    (match, numStr, unitStr) => {
      const lowerUnit = unitStr.toLowerCase();
      const unitPronounced = MEDICAL_UNITS_TR[lowerUnit];
      const numPronounced = normalizeDecimalNumber(numStr);

      if (unitPronounced) {
        return `${numPronounced} ${unitPronounced}`;
      }
      return match;
    }
  );

  // Unicode-güvenli bağımsız kısaltma kontrolü (ASCII \b Türkçe ö/ü harflerini bozmaz)
  const SHORT_UNITS: Record<string, string> = {
    mg: 'miligram',
    mcg: 'mikrogram',
    ug: 'mikrogram',
    'µg': 'mikrogram',
    gr: 'gram',
    ml: 'mililitre',
    lt: 'litre',
    iu: 'ünite',
    tb: 'tablet',
    tab: 'tablet',
    kap: 'kapsül',
  };

  normalized = normalized
    .split(/\s+/)
    .map((word) => {
      const lower = word.toLowerCase().replace(/^[.,;:!?]+|[.,;:!?]+$/g, '');
      if (SHORT_UNITS[lower]) {
        return word.replace(new RegExp(lower, 'i'), SHORT_UNITS[lower]);
      }
      return word;
    })
    .join(' ');

  // Yalnız kalan sayıları da Türkçe kelimeye dönüştür
  normalized = normalized.replace(/\b\d+\b/g, (numStr) => {
    const n = parseInt(numStr, 10);
    return isNaN(n) ? numStr : numberToTurkishWords(n);
  });

  return normalized.replace(/\s+/g, ' ').trim();
}

/**
 * İlaç kullanım talimatını fonetik okunuşa dönüştürür
 */
export function normalizeInstructionTr(instruction?: MedicineInstruction | string): string {
  if (!instruction) return '';

  const lower = instruction.toLowerCase().trim();
  switch (lower) {
    case 'before_meal':
    case 'ac':
    case 'aç':
    case 'aç karnına':
      return 'aç karnına';
    case 'after_meal':
    case 'tok':
    case 'tok karnına':
      return 'tok karnına';
    case 'with_meal':
    case 'yemekle':
    case 'yemekle birlikte':
      return 'yemekle birlikte';
    case 'empty_stomach':
      return 'aç karnına';
    case 'before_sleep':
      return 'yatmadan önce';
    case 'any_time':
    case 'no_matter':
    case 'fark_etmez':
    case 'fark etmez':
      return 'aç veya tok karnına';
    default:
      return instruction;
  }
}

/**
 * İngilizce kullanım talimatı
 */
export function normalizeInstructionEn(instruction?: MedicineInstruction | string): string {
  if (!instruction) return '';

  const lower = instruction.toLowerCase().trim();
  switch (lower) {
    case 'before_meal':
      return 'before meal';
    case 'after_meal':
      return 'after meal';
    case 'with_meal':
      return 'with meal';
    case 'empty_stomach':
      return 'on empty stomach';
    case 'before_sleep':
      return 'before sleep';
    case 'any_time':
    case 'no_matter':
      return 'any time';
    default:
      return instruction;
  }
}

/**
 * Standart ve net hatırlatma cümlesi inşa eder
 */
export interface ReminderSentenceOptions {
  speakMedicineName?: boolean;
  speakDosage?: boolean;
  speakInstructions?: boolean;
}

export function buildNormalizedReminderSentence(
  medicineName: string,
  dosage: string,
  instruction?: MedicineInstruction | string,
  language: 'tr' | 'en' = 'tr',
  options: ReminderSentenceOptions = {
    speakMedicineName: true,
    speakDosage: true,
    speakInstructions: true,
  }
): string {
  const isTr = language === 'tr';
  const parts: string[] = [isTr ? 'İlaç zamanı!' : 'Medicine time!'];

  if (options.speakMedicineName && medicineName) {
    parts.push(medicineName.trim());
  }

  if (options.speakDosage && dosage) {
    const normalizedDosage = isTr ? normalizeDosageTr(dosage) : dosage.trim();
    if (normalizedDosage) {
      parts.push(normalizedDosage);
    }
  }

  let baseSentence = parts.join(', ');

  if (options.speakInstructions && instruction) {
    if (isTr) {
      const normalizedInst = normalizeInstructionTr(instruction);
      if (normalizedInst) {
        baseSentence += `. Lütfen ${normalizedInst} alınız.`;
      }
    } else {
      const normalizedInst = normalizeInstructionEn(instruction);
      if (normalizedInst) {
        baseSentence += `. Please take ${normalizedInst}.`;
      }
    }
  }

  return baseSentence;
}
