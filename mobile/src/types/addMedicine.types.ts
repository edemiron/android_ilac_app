import { MedicineInstruction, MedicineAutocompleteResult, MedicineForm } from './index';

/**
 * AddMedicine form state tipi
 */
export interface AddMedicineFormState {
  name: string;
  dosage: string; // Birleştirilmiş doz (geriye dönüşlü): "2 tablet"
  dosageAmount: string; // Sadece miktar: "2"
  medicineForm: import('./index').MedicineForm; // İlacın formu
  frequency: number;
  instruction: MedicineInstruction;
  selectedColor: string;
  category?: import('./index').MedicineCategory;
  imageUri?: string;
  customTimes: string[];
  useCustomTimes: boolean;

  // Stok takibi
  stockEnabled: boolean;
  stockCount: number;
  stockThreshold: number;
  stockUnit: string;

  // Son kullanma tarihi
  expiryDate: string | null; // ISO date string veya null (opsiyonel)
  expiryReminderDays: number; // Varsayılan: 30
  // Gelişmiş Alarmlar (Faz 2)
  requireBarcodeOnTake: boolean;
  barcode?: string;
  vibrationPattern: 'default' | 'heartbeat' | 'urgent' | 'soft';
  isCritical?: boolean;

  // Gelişmiş Zamanlama
  scheduleType: import('./index').ScheduleType;
  specificDays: number[]; // [0..6] (0=Pazar, 1=Pazartesi, ..., 6=Cumartesi)
  intervalDays: number; // X günde bir (örn: 2)
  cycleDaysOn: number; // Döngüde ilaç alınacak gün sayısı (örn: 21)
  cycleDaysOff: number; // Döngüde ara verilecek gün sayısı (örn: 7)
  endDate: string | null; // Tedavi bitiş tarihi (ISO date string veya null)
}

/**
 * Autocomplete state tipi
 */
export interface AutocompleteState {
  showAutocomplete: boolean;
  results: MedicineAutocompleteResult[];
  isLoading: boolean;
  inputFocused: boolean;
}

/**
 * TimePicker state tipi
 */
export interface TimePickerState {
  showTimePicker: boolean;
  editingTimeIndex: number | null;
  tempTime: Date;
}

export interface AddMedicineRouteParams {
  medicineId?: string;
  scannedName?: string;
  scannedDosage?: string;
  barcode?: string;
  prefillName?: string;
  prefillDosage?: string;
  prefillDosageAmount?: string;
  prefillForm?: MedicineForm;
  prefillFrequency?: number;
  prefillInstruction?: MedicineInstruction;
  prefillBadgeText?: string;
  prefillManufacturer?: string;
  prefillGenericName?: string;
}

/**
 * Form validasyon sonucu
 */
export interface FormValidationResult {
  isValid: boolean;
  errors: {
    name?: string;
    dosage?: string;
  };
}

/**
 * Frequency seçenekleri
 */
export const FREQUENCY_OPTIONS = [1, 2, 3, 4, 5, 6] as const;
export type FrequencyOption = (typeof FREQUENCY_OPTIONS)[number];

/**
 * Maksimum frequency (günde max 24 kez - saatlik)
 */
export const MAX_FREQUENCY = 24;
export const MIN_FREQUENCY = 1;

/** Kayıtlı ad ve doz metninin en fazla uzunluğu (yedek şemasıyla ortak). */
export const MAX_NAME_LENGTH = 200;
export const MAX_DOSAGE_LENGTH = 100;
