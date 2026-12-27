/**
 * useAddMedicine hook pure helper'lari.
 *
 * Sprint 19.3: useAddMedicine.ts (438 satir) icinden pure fonksiyonlar helpers.ts'e
 * tasindi. Bunlar state/hook bagimliligi olmayan, test edilebilir saf donusumler.
 */

import type { MedicineForm } from '../types';
import type { AddMedicineFormState } from '../types/addMedicine.types';
import type { ParsedVoiceMedicine } from '../utils/voiceMedicineParser';
import { getCourseEndDateKey } from '../utils/timeCalculator';

/**
 * Dozaj string'inin basindaki sayiyi ayristir (ornek "500mg tablet" -> "500").
 */
export function parseDosageAmount(dosage: string): string {
  const m = dosage.match(/^([\d.]+)/);
  return m ? m[1] : '1';
}

/**
 * Dozaj string'inden medicine form'u cikar (ornek "500mg tablet" -> "tablet").
 *
 * Önemli: "damla"/"drop" kontrolü "ml" kontrolünden önce yapılmalı,
 * çünkü "damla" kelimesi "ml" substring'ini içerir.
 */
export function parseMedicineForm(dosage: string): MedicineForm {
  const lower = dosage.toLowerCase();
  if (lower.includes('damla') || lower.includes('drop')) return 'drops';
  if (lower.includes('tablet')) return 'tablet';
  if (lower.includes('kaps')) return 'capsule';
  if (lower.includes('ml') || lower.includes('şurup') || lower.includes('syrup')) return 'syrup';
  if (lower.includes('enjeksiyon') || lower.includes('injection') || lower.includes('iğne')) {
    return 'injection';
  }
  if (
    lower.includes('krem') ||
    lower.includes('merhem') ||
    lower.includes('pomad') ||
    lower.includes('jel')
  ) {
    return 'cream';
  }
  if (lower.includes('sprey') || lower.includes('spray')) return 'spray';
  if (lower.includes('inhal') || lower.includes('aerozol')) return 'inhaler';
  if (lower.includes('saşe') || lower.includes('toz')) return 'powder';
  if (lower.includes('fitil')) return 'suppository';
  if (lower.includes('bant') || lower.includes('flaster')) return 'patch';
  return 'tablet';
}

/**
 * Yeni ilac icin baslangic saatlerini olustur (08:00-21:00 arasi esit dagilim).
 */
export function getInitialAutoTimes(count: number): string[] {
  if (count <= 0) return [];
  const startMinutes = 8 * 60;
  const endMinutes = 21 * 60;
  const step = count === 1 ? 0 : (endMinutes - startMinutes) / (count - 1);
  return Array.from({ length: count }, (_, i) => {
    const totalMins = Math.round(startMinutes + step * i);
    const h = Math.floor(totalMins / 60)
      .toString()
      .padStart(2, '0');
    const m = (totalMins % 60).toString().padStart(2, '0');
    return `${h}:${m}`;
  });
}

/**
 * Medicine form etiketleri (TR).
 */
export const FORM_LABELS_TR: Record<MedicineForm, string> = {
  tablet: 'tablet',
  capsule: 'kapsül',
  syrup: 'ml',
  drops: 'damla',
  injection: 'enjeksiyon',
  cream: 'krem',
  spray: 'sprey',
  inhaler: 'püskürtme', // v1.7.1: MedicineForm'a 'inhaler' eklendi
  patch: 'flaster',
  suppository: 'fitil',
  powder: 'saşe',
  other: 'birim',
};

/**
 * Dosage amount + form'dan olusturulan "500 tablet" gibi dosage string'i.
 */
export function buildDosageString(amount: string, form: MedicineForm): string {
  const unit = FORM_LABELS_TR[form] || 'tablet';
  return `${amount || '1'} ${unit}`.trim();
}

/**
 * Sprint 48: pickFirstDefined — verilen sirayla degerlerden ilk non-null/undefined olani doner.
 * Form initial state kullanimi icin optimize edildi: existing > routeParams > default.
 * Pure helper — test edilebilir, generic constraint.
 */
export function pickFirstDefined<T>(...values: (T | null | undefined)[]): T | undefined {
  for (const value of values) {
    if (value !== null && value !== undefined && value !== '') {
      return value;
    }
  }
  return undefined;
}

/**
 * Sprint 48: extractRoutePrefills — AddMedicineRouteParams'tan prefill degerlerini cikarir.
 * Existing medicine, route prefill'ler, scanned data — oncelik sirasiyla ilk non-empty.
 */
export interface RoutePrefillSource {
  existingName?: string;
  existingDosage?: string;
  prefillName?: string;
  prefillDosage?: string;
  scannedName?: string;
  scannedDosage?: string;
}

export function extractRoutePrefills(source: RoutePrefillSource): { name: string; dosage: string } {
  return {
    name: pickFirstDefined(source.existingName, source.prefillName, source.scannedName) || '',
    dosage:
      pickFirstDefined(source.existingDosage, source.prefillDosage, source.scannedDosage) || '',
  };
}

/**
 * Sesli girişten ayrıştırılan ilacı form durumuna uygular (saf fonksiyon).
 *
 * `durationDays` bir "çalışma süresi" olarak ele alınır: yalnızca `endDate` (bitiş tarihi)
 * yazılır. `scheduleType` DEĞİŞTİRİLMEZ; eskiden 'cycle' (21 gün açık / 7 gün kapalı) olarak
 * ayarlanıyordu ve 22-28. günlerde alarm kurulmuyordu.
 */
export function applyParsedVoiceMedicine(
  prev: AddMedicineFormState,
  parsed: ParsedVoiceMedicine,
  now: Date = new Date()
): AddMedicineFormState {
  const updated = { ...prev };
  if (parsed.name) updated.name = parsed.name;
  if (parsed.dosageAmount) {
    updated.dosageAmount = parsed.dosageAmount;
    updated.dosage = parsed.dosage || `${parsed.dosageAmount} MG`;
  }
  if (parsed.medicineForm) updated.medicineForm = parsed.medicineForm;
  if (parsed.frequency) {
    updated.frequency = parsed.frequency;
    updated.customTimes = getInitialAutoTimes(parsed.frequency);
    updated.useCustomTimes = true;
  }
  if (parsed.instruction) updated.instruction = parsed.instruction;
  if (parsed.durationDays) {
    // Bitiş günü kapsayıcıdır: "7 gün" = bugün dahil 7 doz günü (bkz. getCourseEndDateKey).
    // v1.7.10 — YEREL gün. `toISOString()` UTC gününü verir ve TR (UTC+3) için gece yarısına
    // yakın saatlerde tarihi BİR GÜN GERİ kaydırır; `endDate` alarmın kurulup kurulmayacağını
    // belirlediği için kayma tedavinin alarmını bir gün ERKEN susturur.
    updated.endDate = getCourseEndDateKey(parsed.durationDays, now);
  }
  return updated;
}
