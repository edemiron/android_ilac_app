/**
 * StatisticsScreen helpers + sabitler.
 *
 * Sprint 6.1: StatisticsScreen.tsx (910 satir) modularizasyonu.
 */

import { summarizeAdherence } from '../../domain/adherence';
import { isLogOnLocalDate } from '../../domain/doseLog';
import { format } from 'date-fns';
import type { Medicine, MedicineLog, ReminderTime } from '../../types';
import { isMedicineScheduledForDate } from '../../utils/timeCalculator';

export type Period = 'weekly' | 'monthly';

export const DEFAULT_STATISTICS_DAYS = 7;

export interface PeriodConfig {
  type: Period;
  days: 7 | 30;
  label_tr: string;
  label_en: string;
}

export const PERIOD_CONFIGS: Record<Period, PeriodConfig> = {
  weekly: {
    type: 'weekly',
    days: 7,
    label_tr: 'Haftalık',
    label_en: 'Weekly',
  },
  monthly: {
    type: 'monthly',
    days: 30,
    label_tr: 'Aylık',
    label_en: 'Monthly',
  },
};

/**
 * Adherence rate -> renk: iyi (>%80 yesil), orta (%50-80 sari), kotu (<%50 kirmizi).
 */
export function getAdherenceColor(
  rate: number,
  colors: {
    success: string;
    warning: string;
    error: string;
    textMuted: string;
  }
): string {
  if (rate >= 80) return colors.success;
  if (rate >= 50) return colors.warning;
  if (rate > 0) return colors.error;
  return colors.textMuted;
}

/**
 * Adherence rate -> human-readable label (TR + EN).
 */
export function getAdherenceLabel(rate: number, language: 'tr' | 'en'): string {
  if (rate >= 80) return language === 'tr' ? 'Mükemmel' : 'Excellent';
  if (rate >= 50) return language === 'tr' ? 'İyi' : 'Good';
  if (rate > 0) return language === 'tr' ? 'Düşük' : 'Low';
  return language === 'tr' ? 'Veri yok' : 'No data';
}

/**
 * Statistics summary icin medication ranking.
 */
export interface MedicineRanking {
  medicineId: string;
  medicineName: string;
  taken: number;
  skipped: number;
  missed: number;
  adherenceRate: number;
}

/**
 * Sifir bolme korumali adherence rate hesapla (0-100).
 */
export function calculateAdherenceRate(taken: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((taken / total) * 100);
}

/**
 * Statik dataset labels (UI'da kullanilan lokalize etiketler).
 */
export const ADHERENCE_LEGEND = {
  taken: { tr: 'Alınan', en: 'Taken' },
  skipped: { tr: 'Atlanan', en: 'Skipped' },
  missed: { tr: 'Kaçırılan', en: 'Missed' },
} as const;

export const STREAK_LABELS = {
  days_tr: 'gün üst üste',
  days_en: 'day streak',
  title_tr: 'İlaç Serisi',
  title_en: 'Medication Streak',
} as const;

export interface MedicineBreakdownItem {
  medicineId: string;
  name: string;
  dosage?: string;
  form?: string;
  color?: string;
  taken: number;
  skipped: number;
  missed: number;
  /** PLANLANAN doz sayisi (taken + skipped + missed). */
  total: number;
  /**
   * Bu donemde kayit var mi? `false` iken `adherenceRate` GOSTERILMEMELIDIR —
   * arayuz "—" gosterir.
   */
  hasData: boolean;
  adherenceRate: number;
}

/**
 * Ilac bazli uyum dokumu.
 *
 * Hesap `domain/adherence.ts`te (TEK KAYNAK). Eskiden burada
 * `total > 0 ? ... : 100` vardi: bu donemde HIC kaydi olmayan ilac "%100
 * uyumlu" gorunuyordu. Ayni ekranin genel orani ayni durumda "—" gosteriyor;
 * yeni eklenen ya da hic yanitlanmayan bir ilac icin %100 uydurmak doktora
 * giden ozette yanlis bir basari iddiasidir.
 */
export function buildMedicineBreakdown(
  medicines: ReadonlyArray<Medicine>,
  logs: ReadonlyArray<MedicineLog>
): MedicineBreakdownItem[] {
  const list: MedicineBreakdownItem[] = [];

  for (const med of medicines) {
    const summary = summarizeAdherence(logs.filter(l => l.medicineId === med.id));

    // Ilac aktifse veya bu donemde kaydi varsa listeye dahil et.
    if (!med.isActive && !summary.hasData) continue;

    list.push({
      medicineId: med.id,
      name: med.name,
      dosage: med.dosage,
      form: med.form,
      color: med.color,
      taken: summary.taken,
      skipped: summary.skipped,
      missed: summary.missed,
      total: summary.planned,
      hasData: summary.hasData,
      // `hasData` false iken 0 yalnizca tip uyumu icin — gosterilecek deger degil.
      adherenceRate: summary.rate ?? 0,
    });
  }

  return list.sort((a, b) => b.total - a.total);
}

/**
 * Verilen gun icin PLANLI ama henuz COZUMLENMEMIS (log'u olmayan) doz sayisi.
 *
 * Uyum hesabi (`domain/adherence.ts`) yalnizca log'lanmis dozlari sayar: bugunun
 * henuz alinmamis dozlari log uretmedigi icin istatistikte gorunmez, Ana ekran
 * ise bunlari plandan sayar. Bu fonksiyon o farki arayuze tasimak icindir; uyum
 * ORANINI degistirmez (bekleyen doz kacirilmis sayilmaz).
 */
export function countPendingDosesForDay(
  medicines: Medicine[],
  reminderTimes: ReminderTime[],
  medicineLogs: MedicineLog[],
  day: Date
): number {
  const dayStr = format(day, 'yyyy-MM-dd');
  const loggedSlots = new Set(
    medicineLogs
      .filter(l => isLogOnLocalDate(l, dayStr))
      .map(l => `${l.medicineId}|${l.reminderTimeId}`)
  );

  let pending = 0;
  for (const medicine of medicines) {
    if (!medicine.isActive || !isMedicineScheduledForDate(medicine, day)) continue;
    for (const rt of reminderTimes) {
      if (rt.medicineId !== medicine.id || !rt.isEnabled) continue;
      if (!loggedSlots.has(`${medicine.id}|${rt.id}`)) pending++;
    }
  }
  return pending;
}
