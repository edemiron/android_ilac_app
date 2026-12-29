/**
 * İlacın çizileceği biçim. Kayıtlı `form` her zaman kazanır; yoksa yalnız doz ve stok birimi
 * METNİNDEKİ açık sözcüğe bakılır. Hiçbiri yoksa `null` döner ve genel ilaç çizilir.
 */
import type { Medicine, MedicineForm } from '../types';
import { foldTurkish } from '../utils/ereceteDoseReader';

/** Sıra önemli: "jel kapsül" kapsül, "10 ml damla" damladır. Sözcükler katlanmış yazılır. */
const FORM_WORDS: readonly (readonly [MedicineForm, readonly string[]])[] = [
  ['tablet', ['tablet']],
  ['capsule', ['kaps']],
  ['drops', ['damla']],
  ['syrup', ['ml', 'surup']],
  ['injection', ['igne', 'enjeksiyon']],
  ['cream', ['krem', 'merhem', 'pomad', 'jel']],
  ['spray', ['sprey']],
  ['inhaler', ['inhal', 'aerozol']],
  ['powder', ['sase', 'toz']],
  ['patch', ['flaster', 'bant']],
];

export function resolveMedicineForm(
  medicine: Pick<Medicine, 'form' | 'dosage' | 'stockUnit'>
): MedicineForm | null {
  if (medicine.form) return medicine.form;
  const text = foldTurkish(`${medicine.dosage ?? ''} ${medicine.stockUnit ?? ''}`);
  return FORM_WORDS.find(([, words]) => words.some(word => text.includes(word)))?.[0] ?? null;
}
