/** İlaçlarım ekranının saf yardımcıları: son kullanma durumu, doz metni, arama. */

import { differenceInCalendarDays, isValid, parseISO } from 'date-fns';
import type { Medicine } from '../../types';
import { type ExpiryStatus, DEFAULT_REMINDER_DAYS } from './types';
import { resolveCanonicalIngredient } from '../../utils/clinicalSafetyEngine';
import { foldTurkish } from '../../utils/ereceteDoseReader';

/**
 * Medicine expiryDate + reminderDays ikilisine gore expiry status.
 * 'expired' / 'expiring' / 'ok' / 'unknown'.
 * Takvim gunu sayilir. Bugun ekranindaki uyari da bunu kullanir.
 */
export function getExpiryStatus(
  expiryDate: string | undefined,
  reminderDays?: number
): ExpiryStatus {
  if (!expiryDate) return 'unknown';
  try {
    const expiry = parseISO(expiryDate);
    if (!isValid(expiry)) return 'unknown';
    const days = differenceInCalendarDays(expiry, new Date());
    const reminder = reminderDays || DEFAULT_REMINDER_DAYS;
    if (days < 0) return 'expired';
    if (days <= reminder) return 'expiring';
    return 'ok';
  } catch {
    return 'unknown';
  }
}

/**
 * Decode escape sequences in dosage string.
 * (Bugun ekrani da kullanir.)
 */
export function decodeDosage(raw?: string): string {
  if (!raw) return '';
  return raw.replace(/u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
}

type SearchableMedicine = Pick<Medicine, 'name' | 'activeIngredients'>;

/**
 * Arama: ad, kayıtlı etken madde ve addan tanınan yaygın etken madde ("parasetamol" → Parol).
 * Türkçe harfler katlanır; "ibuprofen" yazınca "İbuprofen" de bulunur. Boş arama hepsini geçirir.
 */
export function matchesMedicineSearch(medicine: SearchableMedicine, query: string): boolean {
  const q = foldTurkish(query);
  return foldTurkish(medicine.name).includes(q) || matchedIngredient(medicine, query) !== null;
}

/** Arama ada değil etken maddeye uyduysa o madde: satır neden listede olduğunu yazar. */
export function matchedIngredient(medicine: SearchableMedicine, query: string): string | null {
  const q = foldTurkish(query);
  const { name, activeIngredients = [] } = medicine;
  if (!q || foldTurkish(name).includes(q)) return null;
  const canonical = resolveCanonicalIngredient(name, activeIngredients) ?? '';
  return [...activeIngredients, canonical].find(text => foldTurkish(text).includes(q)) ?? null;
}
