/**
 * aiMedicineService — pure prompt + response helpers.
 *
 * Sprint 7.1: aiMedicineService.ts (650 satir) pure helper extraction.
 * Prompt builder'lar + AI response parser'lar pure modulde —
 * network/Firebase bagimliligi olmadan unit test edilebilir.
 */

import type { GlobalMedicine, AISearchResult } from '../types';
import { normalizeMedicineForm } from '../utils/clinicalMedicineDeduction';

/**
 * Prompt: ilac bilgisi (prospektus) sorgusu.
 */
export function createMedicineInfoPrompt(medicineName: string, dosage?: string): string {
  return `
"${medicineName}${dosage ? ` ${dosage}` : ''}" ilaci hakkinda detayli bilgi ver.

Yaniti SADECE asagidaki JSON formatinda ver:

{
  "found": true,
  "prospectus": {
    "indication": "Ne icin kullanilir (1-2 cumle)",
    "contraindication": "Kimler kullanmamali (1-2 cumle)",
    "sideEffects": ["Yan etki 1", "Yan etki 2", "Yan etki 3"],
    "dosageInstructions": "Nasil kullanilir",
    "warnings": ["Uyari 1", "Uyari 2"],
    "interactions": ["Etkilesim 1", "Etkilesim 2"],
    "pregnancy": "Gebelikte kullanim bilgisi",
    "storage": "Saklama kosullari",
    "activeIngredients": [
      {"name": "Etken madde", "amount": "Miktar"}
    ]
  }
}
`;
}

/**
 * AI response'dan JSON blogunu cikar (bazen ekstra text ekler).
 */
export function extractJsonBlock(response: string): string | null {
  const match = response.match(/\{[\s\S]*\}/);
  return match ? match[0] : null;
}

/**
 * AI JSON yanitini parse et, hata durumunda hata result doner.
 */
export function safeParseAiJson<T = unknown>(
  response: string
): { ok: true; data: T } | { ok: false; error: string } {
  const jsonBlock = extractJsonBlock(response);
  if (!jsonBlock) {
    return { ok: false, error: 'Gecersiz AI yaniti (JSON bulunamadi)' };
  }
  try {
    return { ok: true, data: JSON.parse(jsonBlock) as T };
  } catch {
    return { ok: false, error: 'Gecersiz AI yaniti (JSON parse hatasi)' };
  }
}

/**
 * AI name-search yanitini parse et -> AISearchResult.
 */
export function parseNameSearchResponse(response: string, source: string): AISearchResult {
  const parsed = safeParseAiJson<{
    found?: boolean;
    confidence?: number;
    medicine?: {
      name?: string;
      genericName?: string;
      dosage?: string;
      form?: string;
      manufacturer?: string;
      country?: string;
    };
  }>(response);

  if (!parsed.ok) {
    return { success: false, confidence: 0, error: parsed.error };
  }

  const { found, confidence, medicine } = parsed.data;

  if (!found || !medicine) {
    return {
      success: false,
      confidence: confidence ?? 0,
      error: 'Ilac bulunamadi',
    };
  }

  const result: Partial<GlobalMedicine> = {
    name: medicine.name,
    genericName: medicine.genericName,
    dosage: medicine.dosage,
    form: normalizeMedicineForm(medicine.form) ?? 'other',
    manufacturer: medicine.manufacturer || 'Bilinmiyor',
    country: medicine.country || 'TR',
  };

  return {
    success: true,
    medicine: result,
    confidence: confidence ?? 65,
    source,
  };
}

// ============ KLİNİK ANALİZ — İLAÇ LİSTESİ SINIRLARI ============
//
// Sunucu (`geminiGenerate`) 8000 karakterden uzun prompt'u 'invalid-argument'
// ile reddeder. Klinik analiz prompt'una giren ilaç listesi serbest metin
// (`instructions`) içerdiği için sınırsızdı: çok ilaçlı bir hastada MEŞRU akış
// sessizce kırılıyordu. Liste bu sabitlerle sınırlanır; prompt şablonu
// (~1,6K karakter) + MAX_MED_LIST_CHARS, 8000'in altında kalır.
const MAX_MED_NAME_CHARS = 80;
const MAX_MED_DOSAGE_CHARS = 40;
const MAX_MED_INSTRUCTIONS_CHARS = 100;
const MAX_MED_LIST_CHARS = 5500;

const clip = (value: string | undefined, max: number): string => {
  const text = (value ?? '').replace(/\s+/g, ' ').trim();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
};

interface MedicationPromptList {
  /** Prompt'a girecek, numaralı satırlar. */
  text: string;
  /** Prompt'a GİREN ilaçların adları (analiz kapsamı). */
  included: string[];
  /** Toplam bütçeye sığmadığı için DIŞARIDA kalan ilaç sayısı. */
  omitted: number;
  /** DIŞARIDA kalan ilaçların adları (sıra korunur; `included`'ın devamı). */
  omittedNames: string[];
}

/**
 * Klinik analiz için ilaç listesini sınırlı uzunlukta üretir: alan başına
 * kırpma + toplam karakter bütçesi. Bütçeyi aşan ilaçlar listeden çıkarılır
 * ve `omitted` ile bildirilir (çağıran bunu kullanıcıya göstermeli — sessizce
 * analiz dışı bırakmak yanlış güven verir).
 */
export function buildMedicationPromptList(
  medicines: { name: string; dosage?: string; instructions?: string; frequency?: number }[]
): MedicationPromptList {
  const lines: string[] = [];
  const included: string[] = [];
  let total = 0;

  for (const m of medicines) {
    const line = `${lines.length + 1}. ${clip(m.name, MAX_MED_NAME_CHARS)} (Doz: ${
      clip(m.dosage, MAX_MED_DOSAGE_CHARS) || 'Belirtilmemiş'
    }, Kullanım: ${
      clip(m.instructions, MAX_MED_INSTRUCTIONS_CHARS) || 'Belirtilmemiş'
    }, Sıklık: Günde ${m.frequency || 1} kez)`;
    // +1: satır sonu karakteri.
    if (total + line.length + 1 > MAX_MED_LIST_CHARS) break;
    lines.push(line);
    included.push(m.name);
    total += line.length + 1;
  }

  // Döngü ilk taşmada durur: dışarıda kalanlar listenin `included` sonrasındaki kuyruğudur.
  const omittedNames = medicines.slice(included.length).map(m => m.name);
  return {
    text: lines.join('\n'),
    included,
    omitted: omittedNames.length,
    omittedNames,
  };
}

export const createInfoPrompt = createMedicineInfoPrompt;
export const parseProspectusResponse = parseNameSearchResponse;
