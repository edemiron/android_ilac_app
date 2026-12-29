/** Doz atlama nedeninin okunur adı: takvim ve doktor raporu aynısını yazar. */
import type { MedicineLog } from '../types';

const REASONS: Record<string, { tr: string; en: string }> = {
  side_effect: { tr: 'Yan etki', en: 'Side effect' },
  out_of_stock: { tr: 'İlaç bitti', en: 'Out of stock' },
  felt_better: { tr: 'İyi hissediyor', en: 'Feeling better' },
  doctor_advised: { tr: 'Doktor önerisi', en: 'Doctor advised' },
  forgot: { tr: 'Unutuldu', en: 'Forgot' },
  other: { tr: 'Diğer', en: 'Other' },
};

/** "Yan etki: midem bulandı"; neden seçilmemişse boş. */
export function describeSkipReason(
  { skipReason, skipReasonNote }: Pick<MedicineLog, 'skipReason' | 'skipReasonNote'>,
  language: string
): string {
  if (!skipReason) return '';
  const name = REASONS[skipReason]?.[language === 'tr' ? 'tr' : 'en'] ?? skipReason;
  return skipReasonNote ? `${name}: ${skipReasonNote}` : name;
}
