/**
 * İlaç formlarının tek listesi: seçiciler ve yedek doğrulaması buradan beslenir.
 *
 * `Record` olduğu için `MedicineForm` tipine eklenen bir form buraya yazılmazsa `tsc` durur.
 * Kopyalanan listelerde eksik kalan form seçicide görünmüyor, yedeği de geri yüklenemez yapıyordu.
 */

import type { MedicineForm } from '../types';

interface MedicineFormInfo {
  labelTr: string;
  labelEn: string;
  /** Üç sütunlu ızgarada kelime ortasından bölünen İngilizce ad için kısa yazım */
  shortLabelEn?: string;
  /** Ionicons adı */
  icon: string;
}

// Sıra, seçicilerdeki görünme sırasıdır.
const MEDICINE_FORM_INFO: Record<MedicineForm, MedicineFormInfo> = {
  tablet: { labelTr: 'Tablet', labelEn: 'Tablet', icon: 'tablet-portrait-outline' },
  capsule: { labelTr: 'Kapsül', labelEn: 'Capsule', icon: 'medical-outline' },
  syrup: { labelTr: 'Şurup', labelEn: 'Syrup', icon: 'flask-outline' },
  drops: { labelTr: 'Damla', labelEn: 'Drops', icon: 'water-outline' },
  injection: {
    labelTr: 'İğne',
    labelEn: 'Injection',
    shortLabelEn: 'Inject',
    icon: 'eyedrop-outline',
  },
  cream: { labelTr: 'Krem', labelEn: 'Cream', icon: 'hand-left-outline' },
  spray: { labelTr: 'Sprey', labelEn: 'Spray', icon: 'cloud-outline' },
  inhaler: { labelTr: 'İnhaler', labelEn: 'Inhaler', icon: 'disc-outline' },
  powder: { labelTr: 'Saşe / Toz', labelEn: 'Powder', icon: 'cube-outline' },
  patch: { labelTr: 'Flaster', labelEn: 'Patch', icon: 'bandage-outline' },
  suppository: {
    labelTr: 'Fitil',
    labelEn: 'Suppository',
    shortLabelEn: 'Suppos.',
    icon: 'leaf-outline',
  },
  other: { labelTr: 'Diğer', labelEn: 'Other', icon: 'ellipsis-horizontal-circle-outline' },
};

export const MEDICINE_FORMS = Object.keys(MEDICINE_FORM_INFO) as [MedicineForm, ...MedicineForm[]];

export const MEDICINE_FORM_OPTIONS = MEDICINE_FORMS.map(value => ({
  value,
  ...MEDICINE_FORM_INFO[value],
}));
