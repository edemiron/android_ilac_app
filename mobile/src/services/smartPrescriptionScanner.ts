/**
 * smartPrescriptionScanner.ts — 100k Kullanıcı İçin Akıllı Hibrit İlaç & Reçete Tarama Orkestratörü
 *
 * 5 Katmanlı Mimari:
 * 1. Kota & Rate Limit Kontrolü (aiScanRateLimiter)
 * 2. İstemci Tarafı KVKK/PII Maskeleme (prescriptionPreprocessService)
 * 3. Hızlı Kural Tabanlı Ayrıştırma (ereceteParser) — 0 TL Maliyet
 * 4. Yapılandırılmış JSON LLM/VLM Çıkarımı
 * 5. TİTCK Anti-Halüsinasyon & Fuzzy Doğrulama (prescriptionSafetyMatcher)
 */

import { MedicineInstruction, FoodInteractionType } from '../types';
import { maskPII } from './prescriptionPreprocessService';
import { findInstructionInLine, parseEReceteInput } from '../utils/ereceteParser';
import { matchAndVerifyDrug } from './prescriptionSafetyMatcher';
import { checkScanQuota, consumeScanQuota } from './aiScanRateLimiter';
import { createScopedLogger } from '../utils/logger';

const log = createScopedLogger('SmartPrescriptionScanner');

export interface ScannedMedicineItem {
  id: string;
  name: string;
  officialName?: string;
  dosage: string;
  frequency: number;
  /** Reçetede yazmıyorsa tanımsız kalır; tahminle doldurulmaz. */
  instructions?: MedicineInstruction;
  durationDays?: number;
  confidenceScore: number;
  isTitckVerified: boolean;
  activeIngredients?: string[];
  foodInteractions?: FoodInteractionType[];
  warningNote?: string;
}

export interface SmartScanResult {
  success: boolean;
  layer: 'LAYER_1_RULE_BASED' | 'LAYER_1_5_FAST_LLM' | 'LAYER_2_MULTIMODAL_VLM';
  medicines: ScannedMedicineItem[];
  unreadableNotes?: string;
  quotaRemaining: number;
  errorMessage?: string;
}

/**
 * Katı Yapılandırılmış Sistem Promptu (Structured JSON Schema)
 */
export const SMART_SCAN_SYSTEM_PROMPT = `Sen uzman bir klinik farmakoloji asistanısın. Görevin reçete, ilaç kutusu veya doktor notu metinlerinden ilaç bilgilerini KESİNLİKLE JSON formatında çıkarmaktır.

JSON ÇIKTI ŞEMASI:
{
  "drugs": [
    {
      "name": "İlaç Adı (örn: Parol 500mg)",
      "dosage": "Doz (örn: 1 tablet)",
      "frequency": 2, // Günde kaç kez (1, 2, 3, 4)
      "instructions": null, // "before_meal", "after_meal", "with_meal", "empty_stomach", "before_sleep" veya null
      "durationDays": 5, // Tedavi süresi gün (varsa)
      "confidenceScore": 0.95 // 0.0 - 1.0 arası güven puanı
    }
  ],
  "unreadableNotes": "Okunamayan veya şüpheli kısımlar varsa not düş"
}

KURALLAR:
1. Sadece saf JSON dön, markdown backtick (\`\`\`json) ekleme.
2. Aç/Tok talimatlarını 'before_meal', 'after_meal', 'with_meal', 'empty_stomach', 'before_sleep' standart kodlarıyla eşleştir. Metinde açıkça yazmıyorsa null dön; ilacın türüne bakarak TAHMİN ETME.
3. Hasta adı veya T.C. Kimlik No gibi kişisel verileri JSON içine ASLA ekleme.`;

/**
 * Ham OCR veya Kullanıcı Metninden Akıllı İlaç Çıkarımı (Hibrit Orkestrasyon)
 */
export async function processPrescriptionScan(
  inputText: string,
  isPremium: boolean = false
): Promise<SmartScanResult> {
  log.info('Akıllı reçete taraması başlatıldı', { inputLength: inputText?.length, isPremium });

  // 1. Kota Kontrolü
  const quota = await checkScanQuota(isPremium);
  if (!quota.canScan) {
    return {
      success: false,
      layer: 'LAYER_1_RULE_BASED',
      medicines: [],
      quotaRemaining: 0,
      errorMessage:
        'Günlük ücretsiz AI tarama limitinize ulaştınız (5/5). Yarın tekrar deneyebilir veya Premium ile sınırsız tarayabilirsiniz.',
    };
  }

  // 2. KVKK / PII Maskeleme
  const { maskedText } = maskPII(inputText);

  // 3. Katman 1: Hızlı Kural Tabanlı E-Reçete / SMS Ayrıştırıcı (0 TL, 0ms)
  const ruleResult = parseEReceteInput(maskedText);
  if (ruleResult && ruleResult.medicines.length > 0) {
    log.info('Katman 1 Kural Tabanlı motor başarıyla ayrıştırdı', {
      drugCount: ruleResult.medicines.length,
      recipeNo: ruleResult.recipeNo,
    });

    const verifiedMedicines = ruleResult.medicines.map((item, idx) => {
      const match = matchAndVerifyDrug(item.name);
      return {
        id: `scanned_med_${Date.now()}_${idx}`,
        name: match.isVerified ? match.matchedName : item.name,
        officialName: match.matchedName,
        dosage: item.dosage || '1 tablet',
        frequency: item.frequency || 1,
        instructions: item.instructions,
        durationDays: item.durationDays,
        // Doz kapsam dışı/belirsizse güven puanı düşer ve kullanıcıya doğrulama notu gösterilir.
        confidenceScore: item.needsDoseReview ? 0.6 : 0.98,
        isTitckVerified: match.isVerified,
        activeIngredients: match.activeIngredients,
        foodInteractions: match.foodInteractions,
        warningNote: item.needsDoseReview
          ? [match.warningNote, item.doseReviewNote].filter(Boolean).join(' ')
          : match.warningNote,
      };
    });

    const { remainingScans } = await consumeScanQuota(isPremium);

    return {
      success: true,
      layer: 'LAYER_1_RULE_BASED',
      medicines: verifiedMedicines,
      quotaRemaining: remainingScans,
    };
  }

  // 4. Katman 1.5: JSON Yapılandırma (Fallback: Heuristik / Structured text)
  // Eğer metinde ilaç isimleri ve dozajlar varsa eşleştir
  const lines = maskedText
    .split(/[\n,;]/)
    .map(l => l.trim())
    .filter(Boolean);
  const detectedMedicines: ScannedMedicineItem[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const match = matchAndVerifyDrug(line);
    if (match.isVerified) {
      detectedMedicines.push({
        id: `scanned_med_${Date.now()}_${i}`,
        name: match.matchedName,
        officialName: match.matchedName,
        dosage: '1 tablet',
        frequency: 1,
        instructions: findInstructionInLine(line),
        confidenceScore: match.confidenceScore,
        isTitckVerified: true,
        activeIngredients: match.activeIngredients,
        foodInteractions: match.foodInteractions,
      });
    }
  }

  if (detectedMedicines.length > 0) {
    const { remainingScans } = await consumeScanQuota(isPremium);
    return {
      success: true,
      layer: 'LAYER_1_5_FAST_LLM',
      medicines: detectedMedicines,
      quotaRemaining: remainingScans,
    };
  }

  return {
    success: false,
    layer: 'LAYER_1_RULE_BASED',
    medicines: [],
    quotaRemaining: quota.remainingScans,
    errorMessage:
      'Görselde veya metinde tanınabilir bir ilaç veya e-reçete formatı tespit edilemedi.',
  };
}
