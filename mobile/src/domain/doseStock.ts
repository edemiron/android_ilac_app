/**
 * Bir doz alındığında stoktan düşecek adet ve ondalık stokun yazımı.
 *
 * Adet yalnız dozun birimi stok birimiyle aynıysa bilinir ("2 tablet", stok tablet).
 * "500 mg" dozunda kaç tablet alındığı bilinmez; tahmin yürütülmez, 1 sayılır.
 */
import type { Medicine } from '../types';

const UNKNOWN_DOSE_UNITS = 1;

/**
 * Stok birimi seçenekleri (bkz. `StockSection`) ve doz metnindeki karşılıkları.
 *
 * `max`: bir dozda alınabilecek en büyük adet. "500mg" okunup sonra form seçilince kayıt
 * "500 tablet" oluyor; bu sayı ilacın gücüdür, stoktan düşülürse stok bir dozda biter.
 */
const COUNTED_UNITS = [
  { names: ['tablet', 'tablets'], max: 20 },
  { names: ['kapsul', 'kapsül', 'capsule', 'capsules'], max: 20 },
  { names: ['damla', 'drop', 'drops'], max: 100 },
];

const FRACTION_GLYPHS: Record<string, number> = {
  '¼': 1 / 4,
  '½': 1 / 2,
  '¾': 3 / 4,
  '⅓': 1 / 3,
  '⅔': 2 / 3,
};

/** "2 tablet" → miktar "2 ", birim "tablet". Arada başka metin varsa ("500 mg tablet") birim tutmaz. */
const DOSE_PATTERN = /^([\d\s.,/¼½¾⅓⅔]+)(\D+)$/;

const withoutSpaces = (text: string): string => text.replace(/\s+/g, '');

const findCountedUnit = (text: string) => {
  const name = text.trim().toLowerCase();
  return COUNTED_UNITS.find(unit => unit.names.includes(name));
};

/** "2", "0,5", "1/2", "½", "1 1/2" → sayı; okunamıyorsa `null`. */
function parseAmount(text: string): number | null {
  const amount = text.trim();
  if (/^\d+([.,]\d+)?$/.test(amount)) return Number(amount.replace(',', '.'));

  const glyph = amount.match(/^(\d*)\s*([¼½¾⅓⅔])$/);
  if (glyph) return Number(glyph[1]) + FRACTION_GLYPHS[glyph[2]];

  const fraction = amount.match(/^(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/);
  if (!fraction) return null;
  const [numerator, denominator] = [Number(fraction[2]), Number(fraction[3])];
  // Kayıtta boşluk silindiği için "11/2", "1 1/2" de olabilir: bilinmiyor.
  if (numerator >= denominator) return null;
  return Number(fraction[1] ?? 0) + numerator / denominator;
}

/** Bir dozda stoktan düşecek adet; bilinmiyorsa 1. */
export function stockUnitsPerDose({
  dosage,
  dosageAmount,
  stockUnit,
}: Pick<Medicine, 'dosage' | 'dosageAmount' | 'stockUnit'>): number {
  const dose = dosage?.trim().match(DOSE_PATTERN);
  const unit = stockUnit ? findCountedUnit(stockUnit) : undefined;
  if (!dose || !unit || findCountedUnit(dose[2]) !== unit) return UNKNOWN_DOSE_UNITS;

  // Doz metninin boşlukları kayıtta silinir (`sanitizeDosage`); aynı sayının boşluklu hâli
  // miktar alanındadır. İkisi çelişirse doz metni geçerlidir.
  const amountText =
    dosageAmount && withoutSpaces(dosageAmount) === withoutSpaces(dose[1]) ? dosageAmount : dose[1];
  const amount = parseAmount(amountText);
  return amount && amount <= unit.max ? amount : UNKNOWN_DOSE_UNITS;
}

/** Saklanacak stok: eksiye düşmez, kesirlerden kalan artık tam sayıya oturur. */
export function normalizeStockCount(count: number): number {
  const nearest = Math.round(count);
  const settled = Math.abs(count - nearest) < 0.01 ? nearest : Math.round(count * 10_000) / 10_000;
  return Math.max(0, settled);
}

/** Ekranda ve bildirimde stok: en çok iki ondalık hane, Türkçede virgülle. */
export function formatStockCount(count: number, language: 'tr' | 'en'): string {
  const text = String(Math.round(count * 100) / 100);
  return language === 'tr' ? text.replace('.', ',') : text;
}

/** Stok alanına yazılan metin; boşsa 0, sayı değilse `null`. */
export function parseStockCount(text: string): number | null {
  const typed = text.trim();
  if (!/^\d*([.,]\d*)?$/.test(typed)) return null;
  return normalizeStockCount(Number(typed.replace(',', '.')) || 0);
}
