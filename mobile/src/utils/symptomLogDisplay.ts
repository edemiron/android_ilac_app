/**
 * Ölçüm ve belirti kayıtlarının ekranda yazılışı: ad, değer ve tarih.
 */
import { format } from 'date-fns';
import { enUS, tr } from 'date-fns/locale';

import type { SymptomLog, SymptomType } from '../stores/symptomStore';

type Language = 'tr' | 'en';

export const SYMPTOM_LABELS: Record<SymptomType, Record<Language, string>> = {
  blood_pressure: { tr: 'Tansiyon', en: 'Blood pressure' },
  blood_sugar: { tr: 'Şeker', en: 'Blood sugar' },
  heart_rate: { tr: 'Nabız', en: 'Heart rate' },
  dizziness: { tr: 'Baş dönmesi', en: 'Dizziness' },
  nausea: { tr: 'Bulantı', en: 'Nausea' },
  headache: { tr: 'Baş ağrısı', en: 'Headache' },
  stomach_pain: { tr: 'Mide ağrısı', en: 'Stomach pain' },
  fatigue: { tr: 'Halsizlik', en: 'Fatigue' },
  rash: { tr: 'Döküntü', en: 'Rash' },
  other: { tr: 'Diğer', en: 'Other' },
};

export const SEVERITY_LABELS = {
  mild: { tr: 'Hafif', en: 'Mild' },
  moderate: { tr: 'Orta', en: 'Moderate' },
  severe: { tr: 'Şiddetli', en: 'Severe' },
} as const;

/** Eski sürüm bazı kayıtları değersiz yazdı; eksik değer tahmin edilmez, "-" görünür. */
function formatNumber(value: number | undefined, language: Language): string {
  if (value === undefined) return '-';
  return language === 'tr' ? String(value).replace('.', ',') : String(value);
}

export function formatSymptomValue(log: SymptomLog, language: Language): string {
  const isTr = language === 'tr';
  switch (log.type) {
    case 'blood_pressure': {
      const pressure = `${formatNumber(log.systolic, language)}/${formatNumber(log.diastolic, language)} mmHg`;
      return log.pulse === undefined
        ? pressure
        : `${pressure}, ${isTr ? 'nabız' : 'pulse'} ${formatNumber(log.pulse, language)}`;
    }
    case 'blood_sugar':
      return `${formatNumber(log.glucose, language)} mg/dL`;
    case 'heart_rate':
      return `${formatNumber(log.pulse, language)} ${isTr ? 'atım/dk' : 'bpm'}`;
    default:
      return log.severity ? SEVERITY_LABELS[log.severity][language] : '-';
  }
}

export function formatSymptomDate(log: SymptomLog, language: Language): string {
  return format(new Date(log.timestamp), 'd MMMM yyyy HH:mm', {
    locale: language === 'tr' ? tr : enUS,
  });
}
