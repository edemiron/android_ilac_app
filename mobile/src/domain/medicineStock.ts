import type { Medicine } from '../types';

export interface MedicineStock {
  count: number;
  unit?: string;
  /** Eşikte ya da altında. Duraklatılan ilaç stok tüketmediği için uyarı vermez. */
  low: boolean;
}

const DEFAULT_THRESHOLD = 5;

/** İlacın stok durumu; takip kapalıysa `null`. */
export function getMedicineStock(medicine: Medicine): MedicineStock | null {
  const { stockEnabled, stockCount, stockThreshold, stockUnit, isActive } = medicine;
  // Eski kayıtta `stockEnabled` yoksa girilmiş sayı yine gösterilir, ama uyarı üretmez.
  if (stockEnabled === false || (!stockEnabled && stockCount === undefined)) return null;
  const count = stockCount ?? 0;
  return {
    count,
    unit: stockUnit,
    low: isActive && !!stockEnabled && count <= (stockThreshold ?? DEFAULT_THRESHOLD),
  };
}
