import { AISearchResult } from '../types';
import { getApp } from 'firebase/app';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { createScopedLogger } from '../utils/logger';
// K6 — AI çıktısının şema doğrulaması. Zod projede daha önce YALNIZCA
// `utils/syncDataValidator.ts` içinde kullanılıyordu ve bu akışa hiç bağlı
// değildi; Gemini çıktısı ham `JSON.parse` + tek bir `typeof` kontrolüyle
// hastaya gösteriliyordu.
import { z } from 'zod';
// Sprint 7.1 + 8.1: Pure prompt + response helper'lari inline tanimlar silindi.
// Eski API adlari alias olarak kullaniliyor (backward compat).
import {
  createNameSearchPrompt,
  parseNameSearchResponse,
  createSearchPrompt,
  createInfoPrompt,
  parseProspectusResponse,
  parseAIResponse,
  buildMedicationPromptList,
} from './aiMedicineHelpers';
import { normalizeMedicineForm } from '../utils/clinicalMedicineDeduction';
import { MEDICINE_FORM_OPTIONS } from '../utils/medicineForms';
import { MedicineInstructionSchema } from '../utils/syncDataValidator';
import type { MedicineForm, MedicineInstruction } from '../types';
import { isAiAllowed } from '../stores/consentStore';
import {
  MAX_DOSAGE_LENGTH,
  MAX_FREQUENCY,
  MAX_NAME_LENGTH,
  MIN_FREQUENCY,
} from '../types/addMedicine.types';

const log = createScopedLogger('AIMedicineService');

// ============ FIREBASE FUNCTIONS CONFIG ============

// Firebase Functions kullanarak API çağrıları
// API key'ler sunucu tarafında kalır, client'a gitmez

let functions: ReturnType<typeof getFunctions> | null = null;

/**
 * ⚠️ v1.7.4 (Faz 0.3): BÖLGE ZORUNLU.
 * `getFunctions()` bölgesiz çağrıldığında varsayılan `us-central1`e gider;
 * fonksiyonlar ise `europe-west1`de deploy edili. Her çağrı NOT_FOUND ile
 * düşüyor, `catch` bloğu da "fallback" olarak APK'ya gömülü API anahtarıyla
 * doğrudan Google'a gidiyordu. Yani "anahtarlar sunucuda kalır" yorumu
 * pratikte hiçbir zaman doğru olmadı.
 */
const FUNCTIONS_REGION = 'europe-west1';

function getFunctionsInstance() {
  if (!functions) {
    functions = getFunctions(getApp(), FUNCTIONS_REGION);
  }
  return functions;
}

/**
 * Açık rıza yokken yapay zekâ çağrısı yapıldığında fırlatılır. Ekranlar rızayı çağrıdan
 * ÖNCE ister (`requestConsent('ai')`); bu hata o adımı atlayan yeni bir yolu durdurur ve
 * "yapay zekâ yanıt vermedi" hatasıyla karışmaz.
 */
export class AiConsentRequiredError extends Error {
  constructor() {
    super('Yapay zekâ özellikleri kapalı. Açmak için Ayarlar → Gizlilik bölümünden izin verin.');
    this.name = 'AiConsentRequiredError';
  }
}

/**
 * Tüm AI üretim çağrılarının TEK kapısı: kimlik doğrulamalı Cloud Function.
 * İstemcide API anahtarı YOKTUR; doğrudan sağlayıcıya istek atılmaz.
 * Açık rıza yoksa istek HİÇ atılmaz (bkz. `stores/consentStore.ts`).
 */
async function callGeminiGenerate(params: {
  prompt: string;
  imageBase64?: string;
  imageMimeType?: string;
  model?: string;
  temperature?: number;
  maxOutputTokens?: number;
}): Promise<string | null> {
  if (!(await isAiAllowed())) throw new AiConsentRequiredError();

  try {
    const callable = httpsCallable<typeof params, { success: boolean; result: string }>(
      getFunctionsInstance(),
      'geminiGenerate'
    );
    const response = await callable(params);
    const text = response.data?.result;
    return typeof text === 'string' && text.trim().length > 0 ? text : null;
  } catch (error) {
    // Günlük AI kotası (sunucu: aiGuard.AI_DAILY_LIMIT) dolduysa bu beklenen bir
    // durumdur, hata değil: warn seviyesi. Her iki durumda da çağıranlar null'da
    // mevcut genel hata akışını gösterir.
    if ((error as { code?: string } | null)?.code === 'functions/resource-exhausted') {
      log.warn('geminiGenerate gunluk AI kotasi doldu');
    } else {
      log.error('geminiGenerate cagrisi basarisiz', error);
    }
    return null;
  }
}

/**
 * ⚠️ v1.7.4 (Faz 0.3) — İSTEMCİ TARAFI API ANAHTARI KATMANI KALDIRILDI.
 *
 * Burada eskiden şunlar vardı:
 *   - `DEFAULT_GEMINI_API_KEY`: APK'ya gömülü düz metin anahtar. Hermes
 *     bytecode'undan `strings` ile çıkarılabiliyordu → kota/fatura istismarı.
 *   - `config/ai` dokümanından `geminiApiKey`/`openaiApiKey` okuma. O doküman
 *     `allow read: if true` ile KİMLİK DOĞRULAMASIZ okunabiliyordu, yani
 *     anahtarlar Firestore üzerinden de sızıyordu.
 *   - `@user_custom_gemini_api_key` (AsyncStorage) ile kullanıcı anahtarı —
 *     hiçbir ekrandan yazılmıyordu (ölü yol), ama doğrudan-sağlayıcı
 *     çağrısını meşrulaştırıyordu.
 *
 * Artık TÜM AI çağrıları `callGeminiGenerate` üzerinden kimlik doğrulamalı
 * Cloud Function'a gider. İstemcide anahtar yoktur; sağlayıcıya doğrudan
 * istek atan kod bilinçli olarak SİLİNDİ (OpenAI yolu dahil — o da istemcide
 * anahtar tutmayı gerektiriyordu).
 *
 * Model seçimi de sunucuda, izinli listeyle yapılır.
 */

// ============ BARKOD İLE İLAÇ ARAMA ============

/**
 * Barkod ile AI destekli ilaç arama.
 * v1.7.4: doğrudan Gemini/OpenAI çağrıları kaldırıldı; tek yol sunucu.
 */
export async function searchMedicineByBarcodeAI(barcode: string): Promise<AISearchResult> {
  try {
    const text = await callGeminiGenerate({
      prompt: createSearchPrompt(barcode),
      temperature: 0.1,
      maxOutputTokens: 2048,
    });

    if (!text) {
      return { success: false, confidence: 0, error: 'AI servisi şu anda kullanılamıyor.' };
    }

    return parseAIResponse(text, barcode, 'Gemini');
  } catch (error: unknown) {
    log.error('AI arama hatasi', error);
    const errorMessage = error instanceof Error ? error.message : 'AI araması başarısız oldu.';
    return { success: false, confidence: 0, error: errorMessage };
  }
}

// ============ İSİM İLE İLAÇ ARAMA ============

/**
 * İlaç adı ile AI destekli arama.
 */
export async function searchMedicineByNameAI(name: string): Promise<AISearchResult> {
  try {
    const text = await callGeminiGenerate({
      prompt: createNameSearchPrompt(name),
      temperature: 0.1,
      maxOutputTokens: 2048,
    });

    if (!text) {
      return { success: false, confidence: 0, error: 'AI servisi şu anda kullanılamıyor.' };
    }

    return parseNameSearchResponse(text, 'Gemini');
  } catch (error: unknown) {
    log.error('AI isim aramasi hatasi', error);
    const errorMessage = error instanceof Error ? error.message : 'AI isim araması başarısız oldu.';
    return { success: false, confidence: 0, error: errorMessage };
  }
}

// ============ İLAÇ HAKKINDA BİLGİ GETIR ============

/**
 * İlaç adına göre detaylı bilgi getir (prospektüs).
 * v1.7.4: doğrudan sağlayıcı çağrıları kaldırıldı; tek yol sunucu.
 */
export async function getMedicineInfoAI(
  medicineName: string,
  dosage?: string
): Promise<AISearchResult> {
  try {
    const text = await callGeminiGenerate({
      prompt: createInfoPrompt(medicineName, dosage),
      temperature: 0.2,
      maxOutputTokens: 4096,
    });

    if (!text) {
      return { success: false, confidence: 0, error: 'AI servisi şu anda kullanılamıyor.' };
    }

    return parseProspectusResponse(text, medicineName);
  } catch (error: unknown) {
    log.error('Prospektus getirme hatasi', error);
    const errorMessage = error instanceof Error ? error.message : 'Bilgi getirme başarısız.';
    return { success: false, confidence: 0, error: errorMessage };
  }
}

// ============ YANIT PARSE ============

// ============================================================================
// Sprint 10.4: ServiceResult<T> wrapper alternatifleri — geriye donuk uyumluluk
// korunarak yeni API ekleniyor. Eski fonksiyonlar (Promise<AISearchResult>)
// oldugu gibi kalmaya devam ediyor; yeni Service fonksiyonlari ServiceResult<T> doner.
// ============================================================================

import { withServiceResult, type ServiceResult } from './types';

/**
 * Barkod ile AI arama — ServiceResult<T> wrapper.
 */
export async function searchMedicineByBarcodeAIService(
  barcode: string
): Promise<ServiceResult<AISearchResult>> {
  return withServiceResult(() => searchMedicineByBarcodeAI(barcode), {
    errorCode: 'API_ERROR',
  });
}

/**
 * Isim ile AI arama — ServiceResult<T> wrapper.
 */
export async function searchMedicineByNameAIService(
  name: string
): Promise<ServiceResult<AISearchResult>> {
  return withServiceResult(() => searchMedicineByNameAI(name), {
    errorCode: 'NOT_FOUND',
  });
}

/**
 * Ilac bilgisi getir — ServiceResult<T> wrapper.
 */
export async function getMedicineInfoAIService(
  medicineName: string,
  dosage?: string
): Promise<ServiceResult<AISearchResult>> {
  return withServiceResult(() => getMedicineInfoAI(medicineName, dosage), {
    errorCode: 'API_ERROR',
  });
}

// ============ FOTOĞRAFLA / KUTU OCR İLE İLAÇ TANIMA ============

/** Tanınan bir kod değilse (null, "unknown", serbest metin) talimat bilinmiyor sayılır. */
function parseAiInstruction(value: unknown): MedicineInstruction | undefined {
  const result = MedicineInstructionSchema.safeParse(value);
  return result.success ? result.data : undefined;
}

/** Günde 1-24 arası tam sayı değilse doz sayısı bilinmiyor sayılır: yuvarlamak dozu değiştirir. */
function parseAiFrequency(value: unknown): number | undefined {
  const count = typeof value === 'string' ? Number(value) : value;
  const isValid =
    typeof count === 'number' &&
    Number.isInteger(count) &&
    count >= MIN_FREQUENCY &&
    count <= MAX_FREQUENCY;
  return isValid ? count : undefined;
}

const isRecord = (value: unknown) => typeof value === 'object' && value !== null;

function parseAiText(value: unknown, maxLength: number): string | undefined {
  if (typeof value !== 'string' && typeof value !== 'number') return undefined;
  return String(value).trim().slice(0, maxLength).trim() || undefined;
}

const INSTRUCTION_PROMPT_RULE = `"instructions" yalnız fotoğrafta AÇIKÇA yazıyorsa şu kodlardan biri olsun: "before_meal", "after_meal", "with_meal", "empty_stomach", "before_sleep", "any_time". Yazmıyorsa null dön; ilacın türüne bakarak TAHMİN ETME.`;

const FORM_PROMPT_RULE = `"form" yalnız şu kodlardan biri olsun: ${MEDICINE_FORM_OPTIONS.map(
  form => `"${form.value}" (${form.labelTr})`
).join(', ')}. Hiçbirine uymuyorsa "other", ilacın formu anlaşılmıyorsa null dön.`;

const FREQUENCY_PROMPT_RULE = `"frequency" yalnız fotoğrafta AÇIKÇA yazıyorsa günlük doz sayısı olsun (${MIN_FREQUENCY}-${MAX_FREQUENCY} arası tam sayı). Yazmıyorsa, okunamıyorsa ya da ilaç her gün alınmıyorsa null dön; ilacın türüne bakarak TAHMİN ETME.`;

export interface MedicineBoxOcrResult {
  success: boolean;
  name?: string;
  dosage?: string;
  form?: MedicineForm;
  instructions?: MedicineInstruction;
  confidence?: number;
  error?: string;
}

/**
 * İlaç kutusu fotoğrafından (Base64) isim, dozaj ve form çıkarır (Multimodal Gemini Vision)
 */
export async function recognizeMedicineBoxPhotoAI(
  base64Image: string
): Promise<MedicineBoxOcrResult> {
  try {
    const prompt = `Sen uzman bir eczacılık ve ilaç tanıma yapay zekasısın.
Bu fotoğraftaki ilaç kutusunun üzerindeki bilgileri oku.
Sadece geçerli bir JSON çıktısı üret:
{
  "name": "İlacın adı (örn: Parol, Aspirin)",
  "dosage": "Dozaj (örn: 500mg, 100ml)",
  "form": "form kodu",
  "instructions": null
}
${FORM_PROMPT_RULE}
${INSTRUCTION_PROMPT_RULE}`;

    const textResponse = await callGeminiGenerate({
      prompt,
      imageBase64: base64Image,
      imageMimeType: 'image/jpeg',
      temperature: 0.1,
      maxOutputTokens: 1024,
    });
    if (!textResponse) {
      return { success: false, error: 'Kutudan ilaç bilgisi okunamadı.' };
    }

    let cleanJson = textResponse.trim();
    if (cleanJson.startsWith('```')) {
      cleanJson = cleanJson
        .replace(/^```[a-zA-Z]*\n?/, '')
        .replace(/```$/, '')
        .trim();
    }
    const jsonMatch = cleanJson.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : cleanJson);

    return {
      success: true,
      name: parseAiText(parsed.name, MAX_NAME_LENGTH),
      dosage: parseAiText(parsed.dosage, MAX_DOSAGE_LENGTH),
      form: normalizeMedicineForm(parsed.form),
      instructions: parseAiInstruction(parsed.instructions),
      confidence: 90,
    };
  } catch (error: unknown) {
    log.error('Box OCR error', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Kutu tanıma başarısız.',
    };
  }
}

export interface BatchRecognizedMedicine {
  name: string;
  dosage: string;
  form?: MedicineForm;
  /** Okunamadıysa tanımsız: kullanıcıya sorulur, varsayılan sayı uydurulmaz. */
  frequency?: number;
  instructions?: MedicineInstruction;
  isCritical?: boolean;
}

/**
 * Birden fazla ilaç kutusunu veya reçete belgesini tek fotoğraftan topluca tanır (Multimodal Batch OCR)
 */
export async function recognizeMultipleMedicineBoxesPhotoAI(
  base64Image: string
): Promise<{ success: boolean; medicines: BatchRecognizedMedicine[]; error?: string }> {
  try {
    const prompt = `Sen uzman bir eczacılık ve reçete ayrıştırma yapay zekasısın.
Bu fotoğrafta yer alan tüm ilaç kutularını, blisterleri veya reçetedeki ilaçları tek tek tanı.
Her bir ilaç için adını, dozajını ve formunu çıkar; günlük doz sayısını yalnız fotoğrafta yazıyorsa oku.
Sadece geçerli bir JSON formatında liste döndür:
{
  "medicines": [
    {
      "name": "İlaç Adı (Örn: Parol)",
      "dosage": "500mg",
      "form": "form kodu",
      "frequency": null,
      "instructions": null,
      "isCritical": false
    }
  ]
}
${FORM_PROMPT_RULE}
${FREQUENCY_PROMPT_RULE}
${INSTRUCTION_PROMPT_RULE}`;

    const textResponse = await callGeminiGenerate({
      prompt,
      imageBase64: base64Image,
      imageMimeType: 'image/jpeg',
      temperature: 0.1,
      maxOutputTokens: 2048,
    });
    if (!textResponse) {
      return { success: false, medicines: [], error: 'Görselden ilaç listesi okunamadı.' };
    }

    let cleanJson = textResponse.trim();
    if (cleanJson.startsWith('```')) {
      cleanJson = cleanJson
        .replace(/^```[a-zA-Z]*\n?/, '')
        .replace(/```$/, '')
        .trim();
    }
    const jsonMatch = cleanJson.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : cleanJson);

    const list: BatchRecognizedMedicine[] = Array.isArray(parsed?.medicines)
      ? parsed.medicines.filter(isRecord).map((m: any) => ({
          name: parseAiText(m.name, MAX_NAME_LENGTH) ?? 'İlaç',
          dosage: parseAiText(m.dosage, MAX_DOSAGE_LENGTH) ?? '1 doz',
          form: normalizeMedicineForm(m.form) ?? 'other',
          frequency: parseAiFrequency(m.frequency),
          instructions: parseAiInstruction(m.instructions),
          isCritical: m.isCritical === true,
        }))
      : [];

    return {
      success: true,
      medicines: list,
    };
  } catch (error: unknown) {
    log.error('Batch Box OCR error', error);
    return {
      success: false,
      medicines: [],
      error: error instanceof Error ? error.message : 'Toplu ilaç tanıma başarısız.',
    };
  }
}

// ============ KLİNİK & GIDA ETKİLEŞİMİ AI ANALİZİ ============

/**
 * K6 — Gemini çıktısının şema doğrulaması.
 *
 * ── Neden ─────────────────────────────────────────────────────────────────
 * AI'ın ürettiği klinik tavsiye (etkileşim uyarıları, "güvenlik skoru",
 * besin kuralları) doğrulanmadan hastaya gösteriliyordu. Eski kod:
 *
 *   overallSafetyScore: typeof parsed.overallSafetyScore === 'number'
 *     ? parsed.overallSafetyScore : 85,          // ← SKOR UYDURULUYORDU
 *   criticalAlerts: Array.isArray(...) ? ... : [], // ← ELEMAN ŞEKLİ YOK
 *
 * Yani: skor 0-100 dışına çıkabiliyordu (ör. 999 veya -5, renk ve eşik
 * mantığını bozar), skor YOKSA 85 uyduruluyordu, ve dizi elemanları hiç
 * doğrulanmıyordu — `fw.timingRule`/`fw.severity` ham okunuyordu. Halüsinasyon
 * olmuş bir "sütü 4 saat kes" talimatı veya yanlış bir "yüksek risk" uyarısı
 * hekim talimatı sanılabilirdi; prompt modeli "klinik farmakolog ve tıp
 * doktoru" olarak sunmaya yönlendiriyordu.
 *
 * ── Politika ──────────────────────────────────────────────────────────────
 * - **Skor zorunlu ve 0-100.** Yoksa veya aralık dışındaysa rapor BAŞARISIZ
 *   sayılır; asla bir varsayılan skor UYDURULMAZ. Uydurma bir skor, hastanın
 *   güvenini kalibre edilemez hale getirir.
 * - **Dizi elemanları tek tek doğrulanır, bozuk olan DÜŞÜRÜLÜR.** Tek bir
 *   hatalı besin önerisi tüm raporu çöpe atmamalı; ama bozuk eleman da
 *   hastaya gösterilmemeli. Kaç elemanın düştüğü loglanır (sessiz değil).
 * - **Uzunluk sınırları** var: AI çok uzun veya sonsuz dizi döndürürse UI
 *   kilitlenmesin.
 */
const foodDrinkWarningSchema = z.object({
  food: z.string().min(1).max(120),
  affectedMedicine: z.string().min(1).max(120),
  warning: z.string().min(1).max(600),
  // timingRule AI tarafından atlanabiliyor; kart zaten koşullu render ediyor.
  timingRule: z.string().max(300).optional(),
  // Kart `fw.severity || 'moderate'` ile zaten varsayılıyor; şema da
  // aynı varsayılana sabitliyor ki renk mantığı tanımsız görmesin.
  severity: z.enum(['high', 'moderate', 'low']).optional(),
});

/** 0-100 aralığına ZORUNLU olarak kıstırılmış güvenlik skoru. */
const safetyScoreSchema = z.number().min(0).max(100);

const stringAlertSchema = z.string().min(1).max(600);

const MAX_LIST_ITEMS = 20;

/**
 * Bir diziyi ELEMAN ELEMAN doğrular; bozuk elemanları düşürür, tavan uygular.
 *
 * Neden tüm diziyi birden doğrulamak yerine eleman eleman: tek bir hatalı
 * besin önerisi tüm raporu çöpe atmamalı, ama bozuk eleman da hastaya
 * gösterilmemeli. Düşürme SESSİZ DEĞİL — adet loglanır.
 */
function validateList<T>(
  raw: unknown,
  schema: z.ZodType<T>,
  label: string
): { items: T[]; dropped: number } {
  if (!Array.isArray(raw)) return { items: [], dropped: 0 };

  const capped = raw.slice(0, MAX_LIST_ITEMS);
  const items: T[] = [];
  let dropped = raw.length - capped.length;

  for (const entry of capped) {
    const result = schema.safeParse(entry);
    if (result.success) {
      items.push(result.data);
    } else {
      dropped += 1;
    }
  }

  if (dropped > 0) {
    log.warn('AI klinik raporu: geçersiz elemanlar DÜŞÜRÜLDÜ', { list: label, dropped });
  }
  return { items, dropped };
}

export interface ClinicalInteractionAIReport {
  success: boolean;
  overallSafetyScore: number; // 0-100 (100 = En Güvenli)
  summary: string;
  criticalAlerts: string[];
  foodDrinkWarnings: {
    food: string;
    affectedMedicine: string;
    warning: string;
    timingRule: string;
    severity: 'high' | 'moderate' | 'low';
  }[];
  lifestyleTips: string[];
  analyzedMedicines: string[];
  /**
   * true: liste bütçeye sığmadığı için bazı ilaçlar analize GİRMEDİ; skor ve
   * sonuç yalnızca `analyzedMedicines` içindir. Arayüz skoru "güvenli" hükmü
   * gibi göstermemeli (yanlış güven).
   */
  partial?: boolean;
  /** `partial` iken analiz dışı kalan ilaç adları. */
  omittedMedicines?: string[];
  error?: string;
}

/**
 * Kullanıcının tüm kayıtlı ilaçlarını Gemini 3.6 Flash ile analiz ederek
 * kişiselleştirilmiş klinik güvenlik, gıda/içecek ve yaşam tarzı raporu üretir.
 */
export async function analyzeClinicalAndFoodInteractionsWithAI(
  medicines: { name: string; dosage?: string; instructions?: string; frequency?: number }[],
  language: 'tr' | 'en' = 'tr'
): Promise<ClinicalInteractionAIReport> {
  try {
    if (!medicines || medicines.length === 0) {
      return {
        success: true,
        overallSafetyScore: 100,
        summary:
          language === 'tr' ? 'Kayıtlı aktif ilaç bulunamadı.' : 'No active medicines registered.',
        criticalAlerts: [],
        foodDrinkWarnings: [],
        lifestyleTips: [],
        analyzedMedicines: [],
      };
    }

    // Prompt sunucuda 8000 karakterle sınırlı; liste alan başına kırpılır ve
    // toplam bütçeyle sınırlanır (bkz. buildMedicationPromptList).
    const {
      text: medListStr,
      included: analyzedNames,
      omitted: omittedCount,
      omittedNames,
    } = buildMedicationPromptList(medicines);

    const prompt = `Sen uzman bir klinik farmakolog ve tıp doktoru yapay zekasısın.
Hastanın şu anda kullandığı aktif ilaç listesi aşağıdadır:
${medListStr}

Lütfen bu ilaç kombinasyonunu derinlemesine analiz et:
1. İlaçların birbiriyle olası farmakolojik veya toksik etkileşimleri (Drug-Drug).
2. İlaçların gıdalarla, içeceklerle (Greyfurt, Süt/Kalsiyum, Alkol, Kafein/Kahve, Potasyumlu besinler, K Vitamini) etkileşimleri ve saat aralığı kuralları (Drug-Food).
3. Güneş ışığı (fotosensitivite), açlık/tokluk veya böbrek/karaciğer yükü.
4. Genel Güvenlik Skoru (0-100 puan; 100 risksiz, 50 orta risk, 20 çok tehlikeli).

ÇIKTIYI SADECE AŞAĞIDAKİ GEÇERLİ JSON FORMATINDA DÖN:
{
  "overallSafetyScore": 85,
  "summary": "İlaçlarınız genel olarak uyumlu görünmektedir ancak...",
  "criticalAlerts": [
    "Aspirin ve Apranax birlikte alınırsa mide kanaması riski artar."
  ],
  "foodDrinkWarnings": [
    {
      "food": "Süt ve Yoğurt",
      "affectedMedicine": "Cipro",
      "warning": "Kalsiyum ilacın emilimini %60 düşürür.",
      "timingRule": "İlaç saatinden 2 saat önce ve 4 saat sonraya kadar süt ürünü almayınız.",
      "severity": "high"
    }
  ],
  "lifestyleTips": [
    "Bol su ile içiniz.",
    "Güneşe çıkarken koruyucu krem sürünüz."
  ]
}

Tüm metinleri ${language === 'tr' ? 'Türkçe' : 'İngilizce'} yaz. JSON dışında hiçbir metin veya markdown ekleme.`;

    // v1.7.4: kimlik doğrulamalı Cloud Function üzerinden — hasta ilaç listesi
    // artık istemciye gömülü anahtarla doğrudan Google'a gönderilmiyor.
    const textResponse = await callGeminiGenerate({
      prompt,
      temperature: 0.2,
      maxOutputTokens: 2048,
    });

    if (!textResponse) {
      return {
        success: false,
        // ⚠️ Eski değer 80 idi: AI'dan HİÇ YANIT GELMEDİĞİ halde hastaya
        // "80/100 güvenli" gösteriliyordu. Yanıt yoksa skor da yoktur.
        overallSafetyScore: 0,
        summary: language === 'tr' ? 'Yanıt alınamadı.' : 'No response from AI.',
        criticalAlerts: [],
        foodDrinkWarnings: [],
        lifestyleTips: [],
        analyzedMedicines: analyzedNames,
        error: language === 'tr' ? 'AI yanıt döndürmedi' : 'AI returned no response',
      };
    }

    let cleanJson = textResponse.trim();
    if (cleanJson.startsWith('```')) {
      cleanJson = cleanJson
        .replace(/^```[a-zA-Z]*\n?/, '')
        .replace(/```$/, '')
        .trim();
    }
    const jsonMatch = cleanJson.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : cleanJson);

    // ── K6: skor ZORUNLU ve 0-100. UYDURMA YOK. ──────────────────────────
    const scoreResult = safetyScoreSchema.safeParse(parsed?.overallSafetyScore);
    if (!scoreResult.success) {
      // Eski kod burada `typeof === 'number' ? ... : 85` ile SKOR UYDURUYORDU
      // ve `AIClinicalShieldCard` `success`'i hiç okumadığı için bu sayı
      // hastaya GEÇERLİ BİR KLİNİK HÜKÜM olarak gösteriliyordu.
      log.warn('AI klinik raporu: overallSafetyScore geçersiz → rapor BAŞARISIZ', {
        received: parsed?.overallSafetyScore,
      });
      return {
        success: false,
        // ⚠️ 0 bir "skor" değil, "skor YOK" işaretidir. Kart `success:false`
        // iken skoru RENDER ETMEZ (bkz. AIClinicalShieldCard.tsx).
        overallSafetyScore: 0,
        summary:
          language === 'tr'
            ? 'AI klinik analizi doğrulanamadı. Lütfen tekrar deneyin.'
            : 'AI clinical analysis could not be validated. Please try again.',
        criticalAlerts: [],
        foodDrinkWarnings: [],
        lifestyleTips: [],
        analyzedMedicines: analyzedNames,
        error: 'overallSafetyScore eksik veya 0-100 aralığı dışında',
      };
    }

    // Liste uzunluğu yüzünden analiz dışı kalan ilaç varsa kullanıcıya AÇIKÇA
    // söylenir: bu ilaçlar için "güvenli" sonucu çıkarılamaz.
    const omittedNote =
      omittedCount > 0
        ? language === 'tr'
          ? ` Not: Liste çok uzun olduğu için ${omittedCount} ilaç analize dahil edilemedi; bunlar için hekiminize veya eczacınıza danışın.`
          : ` Note: ${omittedCount} medicine(s) could not be included because the list is too long; ask your doctor or pharmacist about them.`
        : '';

    const alerts = validateList(parsed?.criticalAlerts, stringAlertSchema, 'criticalAlerts');
    const warnings = validateList(
      parsed?.foodDrinkWarnings,
      foodDrinkWarningSchema,
      'foodDrinkWarnings'
    );
    const tips = validateList(parsed?.lifestyleTips, stringAlertSchema, 'lifestyleTips');
    const summaryResult = z.string().max(2000).safeParse(parsed?.summary);

    return {
      success: true,
      overallSafetyScore: scoreResult.data,
      summary:
        (summaryResult.success
          ? summaryResult.data
          : language === 'tr'
            ? 'Klinik analiz tamamlandı.'
            : 'Clinical analysis complete.') + omittedNote,
      criticalAlerts: alerts.items,
      // Şema `timingRule`/`severity`'yi opsiyonel doğruluyor (AI atlayabilir);
      // arayüz tipi bunları zorunlu beklediği için burada varsayılana
      // sabitleniyor. Kart zaten `fw.severity || 'moderate'` kullanıyordu —
      // aynı varsayılan, ama artık TİP düzeyinde garanti.
      foodDrinkWarnings: warnings.items.map(w => ({
        food: w.food,
        affectedMedicine: w.affectedMedicine,
        warning: w.warning,
        timingRule: w.timingRule ?? '',
        severity: w.severity ?? 'moderate',
      })),
      lifestyleTips: tips.items,
      analyzedMedicines: analyzedNames,
      // Dışarıda kalan ilaç varsa skor KISMİ listeden hesaplandı: işaretle ki
      // kart skoru bütün liste için geçerli bir güvenlik hükmü gibi çizmesin.
      ...(omittedCount > 0 ? { partial: true, omittedMedicines: omittedNames } : {}),
    };
  } catch (error: unknown) {
    log.error('analyzeClinicalAndFoodInteractionsWithAI error', error);
    return {
      success: false,
      // ⚠️ Eski değer 80 idi: analiz TAMAMEN BAŞARISIZ olduğu halde hastaya
      // "80/100 güvenli" gösteriliyordu. Bu, güveni kalibre edilemez hale
      // getiren bir uydurma skordu. Artık 0 = "skor yok" ve kart render etmiyor.
      overallSafetyScore: 0,
      summary: language === 'tr' ? 'Analiz sırasında hata oluştu.' : 'Error during analysis.',
      criticalAlerts: [],
      foodDrinkWarnings: [],
      lifestyleTips: [],
      analyzedMedicines: medicines.map(m => m.name),
      error: error instanceof Error ? error.message : 'Bilinmeyen hata',
    };
  }
}
