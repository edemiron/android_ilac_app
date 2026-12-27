/**
 * Sync Data Validator
 *
 * Uses Zod schemas to validate data coming from cloud sync.
 * This prevents corrupted or malicious data from entering the store.
 */
import { z } from 'zod';
import type { Medicine, MedicineLog, ReminderTime } from '../types';
import { MAX_DOSAGE_LENGTH, MAX_FREQUENCY, MAX_NAME_LENGTH } from '../types/addMedicine.types';
// Zaman damgasi -> ISO donusumunun tek kaynagi (bulut normalizasyonuyla paylasilir).
import { toIsoString } from '../domain/timestamps';
import { normalizeMedicineForm } from './clinicalMedicineDeduction';
import { MEDICINE_FORMS } from './medicineForms';

/**
 * Time format regex: HH:MM (00:00 - 23:59)
 */
const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Color format regex: Hex color (#RRGGBB or #RGB)
 */
const COLOR_REGEX = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;

/**
 * Medicine instruction types
 */
export const MedicineInstructionSchema = z.enum([
  'before_meal',
  'after_meal',
  'with_meal',
  'empty_stomach',
  'before_sleep',
  'any_time',
]);

// Eski sürümler fotoğraftan okunan değerleri doğrulamadan kaydedebiliyordu. Tek ilaçtaki böyle bir
// değer yedeğin tamamını reddettirmez: form listedeki bir koda çevrilir, talimat bilinmiyor
// sayılır, doz sayısı aralığa çekilir, uzun metin kısaltılır.
const MedicineFormSchema = z
  .enum(MEDICINE_FORMS)
  .catch(ctx => normalizeMedicineForm(ctx.input) ?? 'other');

// Yukarı yuvarlanır: 2,5 kaydı için uygulama 3 hatırlatma saati kurmuştu (calculateMedicineTimes).
// Sıfır ve eksi sayı için saat hiç kurulmamıştı; o kayıt bozuktur, reddedilir.
const MedicineFrequencySchema = z
  .number()
  .positive()
  .transform(count => Math.min(MAX_FREQUENCY, Math.ceil(count)));

const truncatedText = (maxLength: number) =>
  z
    .string()
    .min(1)
    .transform(text => text.slice(0, maxLength));

const MedicineCategorySchema = z.enum([
  'painkiller',
  'vitamin',
  'heart',
  'nervous',
  'antibiotic',
  'respiratory',
  'digestive',
  'diabetes',
  'bone',
  'other',
]);

/**
 * Medicine schema
 */
const MedicineSchema = z
  .object({
    id: z.string().min(1),
    name: truncatedText(MAX_NAME_LENGTH),
    dosage: truncatedText(MAX_DOSAGE_LENGTH),
    frequency: MedicineFrequencySchema,
    instructions: MedicineInstructionSchema.optional().catch(undefined),
    color: z.string().regex(COLOR_REGEX, 'Invalid color format'),
    icon: z.string().optional(),
    startDate: z.string(),
    endDate: z.string().optional(),
    isActive: z.boolean(),
    createdAt: z.string(),
    updatedAt: z.string(),
    customTimes: z.array(z.string().regex(TIME_REGEX)).optional(),
    // Stok takibi
    stockEnabled: z.boolean().optional(),
    stockCount: z.number().optional(),
    stockThreshold: z.number().optional(),
    stockUnit: z.string().optional(),
    // Son kullanma tarihi
    expiryDate: z.string().optional(),
    expiryReminderDays: z.number().optional(),
    // Gelişmiş alarmlar
    requireBarcodeOnTake: z.boolean().optional(),
    barcode: z.string().optional(),
    vibrationPattern: z.enum(['default', 'heartbeat', 'urgent', 'soft']).optional(),
    // Zamanlama & Döngü
    scheduleType: z.enum(['daily', 'specific_days', 'interval_days', 'cycle']).optional(),
    specificDays: z.array(z.number()).optional(),
    intervalDays: z.number().optional(),
    cycleDaysOn: z.number().optional(),
    cycleDaysOff: z.number().optional(),
    // Ek alanlar
    imageUri: z.string().optional(),
    category: MedicineCategorySchema.optional(),
    form: MedicineFormSchema.optional(),
    // Uygulamanin gercekte urettigi, ama semada eksik olan alanlar. `.strict()`
    // bunlari REDDEDIYORDU: gercek bir yedegi/buluttan gelen kaydi
    // importData'ya vermek "Unrecognized key" ile basarisiz olurdu. Kapsam,
    // dosya sonundaki derleme-zamani kontrolleriyle kilitlidir.
    dosageAmount: z.string().optional(),
    imageStoragePath: z.string().optional(),
    imageMimeType: z.string().optional(),
    imageSize: z.number().optional(),
    imageUpdatedAt: z.string().optional(),
    isCritical: z.boolean().optional(),
    foodInteractions: z
      .array(
        z.enum([
          'dairy',
          'grapefruit',
          'alcohol',
          'sunlight',
          'caffeine',
          'empty_stomach_strict',
          'potassium',
          'vitamin_k',
          'tyramine',
        ])
      )
      .optional(),
    activeIngredients: z.array(z.string()).optional(),
    titckKubKtUrl: z.string().optional(),
    missedDoseRule: z
      .enum(['take_now_if_half_time', 'skip_if_close_to_next', 'never_double_dose'])
      .optional(),
    refillThreshold: z.number().optional(),
    batchNumber: z.string().optional(),
  })
  .strict();

/**
 * Reminder time schema
 */
const ReminderTimeSchema = z
  .object({
    id: z.string().min(1),
    medicineId: z.string().min(1),
    time: z.string().regex(TIME_REGEX, 'Invalid time format (expected HH:MM)'),
    notificationId: z.string().optional(),
    isEnabled: z.boolean(),
    updatedAt: z.string().optional(),
    smokeTriggerTime: z.string().optional(),
  })
  .strict();

/**
 * Medicine log status
 */
const MedicineLogStatusSchema = z.enum(['pending', 'taken', 'skipped', 'missed']);

/**
 * Firestore `serverTimestamp()` degerinin yedege JSON olarak yazilmis hali
 * (`{ seconds, nanoseconds, type? }`) ya da ISO string'i. `MedicineLogSchema`
 * bunu ISO string'e cevirir (bkz. `domain/timestamps.ts`).
 */
const ServerTimestampSchema = z.union([
  z.string(),
  z
    .object({
      seconds: z.number(),
      nanoseconds: z.number(),
      type: z.string().optional(),
    })
    .strict(),
]);

/**
 * Medicine log schema
 *
 * Bakicinin "Hasta aldi" ile yazdigi kayit (`caregiverService.
 * logMedicineTakenByCaregiver`) MESRU bir sekildir ve hastanin yerel
 * `medicineLogs`una + yedegine girer: `source`, `actorUid`, `createdAtServer`
 * tasir, `reminderTimeId` yoktur, `medicineId` bos olabilir. `.strict()` bunu
 * reddedince TUM yedek geri yuklenemiyordu. Burada yalnizca bu sekil kabul
 * edilir; baska bilinmeyen anahtar yine reddedilir.
 *
 * ⚠️ Geri yukleme, bulut normalizasyonunun (`normalizeCloudMedicineLog`)
 * urettigi sekli BIREBIR korumali; aksi halde yerel kayit buluttaki
 * dokumandan "icerik olarak farkli" gorunur ve sonraki senkron (`batch.set`,
 * birlestirme yok) bakici dokumanini ezip sunucu zaman damgasini siler:
 *
 *  - `reminderTimeId` yoksa YOK kalir (varsayilan yok). Bos string yazmak
 *    icerigi degistirir. `domain/doseLog.ts` zaten `reminderTimeId`yi yalnizca
 *    kimlik eslesmesinde kullanir; yok/bos ayni sonucu verir. Eski bir surumun
 *    `''` olarak yedege yazdigi deger de yok sayilir (hastanin kendi logunun
 *    `reminderTimeId`si hicbir zaman bos degildir).
 *  - `createdAtServer` ATILMAZ; `firestoreSync` ile AYNI yardimciyla ISO
 *    string'e cevrilir (kalici KVKK butunlugu: bakici kaydinin sunucu zamani).
 */
const MedicineLogSchema = z
  .object({
    id: z.string().min(1),
    medicineId: z.string(),
    medicineName: z.string().optional(),
    reminderTimeId: z
      .string()
      .optional()
      .transform(value => (value === '' ? undefined : value)),
    scheduledTime: z.string(),
    takenAt: z.string().optional(),
    status: MedicineLogStatusSchema,
    note: z.string().max(500).optional(),
    skipReason: z.string().optional(),
    skipReasonNote: z.string().max(500).optional(),
    notificationId: z.string().optional(),
    createdAt: z.string().optional(),
    source: z.string().max(64).optional(),
    actorUid: z.string().max(128).optional(),
    createdAtServer: ServerTimestampSchema.optional().transform(value => toIsoString(value)),
  })
  .strict();

/**
 * User settings schema
 */
const UserSettingsSchema = z.object({
  wakeUpTime: z.string().regex(TIME_REGEX, 'Invalid wake up time format'),
  sleepTime: z.string().regex(TIME_REGEX, 'Invalid sleep time format'),
  notificationSound: z.string(),
  vibrationEnabled: z.boolean(),
  fullScreenAlarmEnabled: z.boolean(),
  hideMedicineNameInReminders: z.boolean().optional(),
  language: z.enum(['tr', 'en']),
  alarmSound: z
    .enum([
      'soft_chime',
      'crystal_bell',
      'zen_garden',
      'clinical_pulse',
      'urgent_alert',
      'morning_vital',
      'alarm',
      'default',
      'gentle',
      'urgent',
    ])
    .default('soft_chime'),
  alarmVolume: z.number().min(0).max(100).default(80),
  snoozeDuration: z.number().min(0.25).max(60),
  maxSnoozeCount: z.number().min(1).max(20).default(3),
  quietHoursEnabled: z.boolean(),
  quietHoursStart: z.string().regex(TIME_REGEX, 'Invalid quiet hours start time'),
  quietHoursEnd: z.string().regex(TIME_REGEX, 'Invalid quiet hours end time'),
  alarmModeEnabled: z.boolean(),
  conflictIntervalMinutes: z.number().min(5).max(60).default(10),
  seniorModeEnabled: z.boolean().optional(),
  // v1.7.1: bulut birlestirmesinde son-yazan-kazanir damgasi. `z.object()`
  // strict DEGIL, yani semada YER ALMAYAN alanlar SESSIZCE SILINIR — damga
  // burada tanimli olmasa import yolunda kaybolurdu.
  settingsUpdatedAt: z.string().optional(),
  // Güvenlik ayarları
  securityEnabled: z.boolean().optional(),
  securityType: z.enum(['pin', 'biometric', 'both', 'none']).optional(),
  securityPin: z.string().optional(),
  biometricsEnabled: z.boolean().optional(),
  lockTimeout: z.number().optional(),
  lastActiveTime: z.string().optional(),
  // TTS Sesli Okuma ayarları
  ttsEnabled: z.boolean().optional(),
  ttsVolume: z.number().optional(),
  ttsRepeatCount: z.number().optional(),
  ttsSpeakMedicineName: z.boolean().optional(),
  ttsSpeakDosage: z.boolean().optional(),
  ttsSpeakInstructions: z.boolean().optional(),
  // Kalıcı bildirim ayarları
  persistentNotificationEnabled: z.boolean().optional(),
  persistentNotificationDuration: z.number().optional(),
});

/**
 * Complete sync data schema
 */
const SyncDataSchema = z
  .object({
    medicines: z.array(MedicineSchema),
    reminderTimes: z.array(ReminderTimeSchema),
    medicineLogs: z.array(MedicineLogSchema),
    settings: UserSettingsSchema,
  })
  .strict();

/**
 * Derleme-zamani kapsam kontrolu: `types/index.ts`'e eklenen her alan buradaki
 * semaya da eklenmezse `tsc` basarisiz olur. (`.strict()` bilinmeyen alani
 * reddettigi icin eksik alan = gercek veriyi dogrulamadan reddetmek.)
 */
type MissingKeys<TDomain, TSchema> = Exclude<keyof TDomain, keyof TSchema>;
const _schemaCoversDomainTypes: [
  MissingKeys<Medicine, z.infer<typeof MedicineSchema>>,
  MissingKeys<ReminderTime, z.infer<typeof ReminderTimeSchema>>,
  MissingKeys<MedicineLog, z.infer<typeof MedicineLogSchema>>,
] extends [never, never, never]
  ? true
  : never = true;
void _schemaCoversDomainTypes;

/**
 * Type inferred from Zod schema
 */
export type ValidatedSyncData = z.infer<typeof SyncDataSchema>;

/**
 * Custom error class for validation errors
 */
export class SyncDataValidationError extends Error {
  constructor(
    message: string,
    public readonly issues: z.ZodIssue[]
  ) {
    super(message);
    this.name = 'SyncDataValidationError';
  }
}

/**
 * Validation result type
 */
export type ValidationResult =
  | { success: true; data: ValidatedSyncData }
  | { success: false; error: SyncDataValidationError };

/**
 * Validates sync data from cloud.
 *
 * @param data - Raw data from cloud sync
 * @returns Validation result with either validated data or error
 */
export function validateSyncData(data: unknown): ValidationResult {
  // Handle null/undefined input
  if (data === null || data === undefined) {
    return {
      success: false,
      error: new SyncDataValidationError('Sync data is null or undefined', []),
    };
  }

  const result = SyncDataSchema.safeParse(data);

  if (result.success) {
    return {
      success: true,
      data: result.data,
    };
  }

  return {
    success: false,
    error: new SyncDataValidationError(
      `Sync data validation failed: ${result.error.issues.map(i => i.message).join(', ')}`,
      result.error.issues
    ),
  };
}

/**
 * Validates and throws if invalid (for use cases where exception is preferred)
 */
export function validateSyncDataOrThrow(data: unknown): ValidatedSyncData {
  const result = validateSyncData(data);

  if (!result.success) {
    throw result.error;
  }

  return result.data;
}
