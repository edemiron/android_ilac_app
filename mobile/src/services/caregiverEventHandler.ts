/**
 * Caregiver notification event handler — Sprint 71.
 *
 * notifee.onForegroundEvent dinleyicisi. Caregiver notification'larındaki
 * "Hasta Aldı" / "Ara" action buttonlarına basıldığında callback'leri
 * işler. Background event'ler için onBackgroundEvent da eklenir.
 *
 * Caregiver (aile bireyi) kendi telefonundan "Hasta Aldı" butonuna bastığında
 * Firestore'da medicineLog güncellenir (gerçek zamanlı senkronizasyon).
 * Production-ready değil — gerçek auth + per-cinsiyet izni gerekli.
 */

import { useEffect } from 'react';
import notifee, { EventType, Event } from '@notifee/react-native';
import { CAREGIVER_ACTION_TAKEN, CAREGIVER_ACTION_CALL } from './caregiverNotification';
import { createScopedLogger } from '../utils/logger';

const log = createScopedLogger('CaregiverEventHandler');

/**
 * "Hasta Aldı" bildirim verisinden çözülen, doz kaydını DOĞRU hastaya/doza yazmaya yetecek alanlar.
 *
 * Bildirim `data`sı (sunucu FCM'i, `notifyCaregiverLocally`, bakıcı takip bildirimi) metin taşır
 * ama eski/eksik sürümlerde alanların bir kısmı yoktur; hepsi opsiyoneldir ve eksik olan ASLA
 * hata üretmez (yazıcı eski davranışa — ilaç adı + saat — düşer).
 */
export interface CaregiverTakenPayload {
  /** Bildirimin ait olduğu hasta; yoksa '' (çağıran aktif hastaya düşer). */
  patientId: string;
  medicineName: string;
  /** Günlü yerel (`yyyy-MM-ddTHH:mm:00`) ya da eski `HH:mm` doz zamanı; yoksa ''. */
  doseTime: string;
  medicineId?: string;
  reminderTimeId?: string;
}

const UNKNOWN_MEDICINE_NAME = 'Bilinmeyen ilaç';

/** Boş olmayan metin ya da `undefined` (notifee `data` değerleri metin/sayı/nesne olabilir). */
function asNonEmptyString(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
}

/**
 * Bildirim `data`sından "Hasta Aldı" yükünü çözer. Eski yük (alanların çoğu yok), `undefined`
 * ve beklenmeyen tipler güvenle boş değerlere düşer. Doz zamanı: `doseTime`, yoksa `scheduledTime`.
 */
export function parseCaregiverTakenPayload(data: unknown): CaregiverTakenPayload {
  const record = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>;
  const payload: CaregiverTakenPayload = {
    patientId: asNonEmptyString(record.patientId) ?? '',
    medicineName: asNonEmptyString(record.medicineName) ?? UNKNOWN_MEDICINE_NAME,
    doseTime: asNonEmptyString(record.doseTime) ?? asNonEmptyString(record.scheduledTime) ?? '',
  };
  const medicineId = asNonEmptyString(record.medicineId);
  const reminderTimeId = asNonEmptyString(record.reminderTimeId);
  if (medicineId) payload.medicineId = medicineId;
  if (reminderTimeId) payload.reminderTimeId = reminderTimeId;
  return payload;
}

export interface CaregiverEventCallbacks {
  onPatientTook?: (payload: CaregiverTakenPayload) => void;
  /** Bildirim hangi hastaya aitse onun kimliği; eski yükte yoktur. */
  onCallPatient?: (patientId?: string) => void;
  onDismiss?: () => void;
}

/**
 * Foreground + background event listener'ları kurar.
 * Component mount edildiğinde çağrılmalı (örn. App.tsx).
 */
export function useCaregiverEventHandler(callbacks: CaregiverEventCallbacks) {
  useEffect(() => {
    // Foreground events
    const unsubscribeForeground = notifee.onForegroundEvent(({ type, detail }: Event) => {
      handleEvent(type, detail, callbacks);
    });

    return () => {
      unsubscribeForeground();
    };
  }, [callbacks]);
}

function handleEvent(type: EventType, detail: Event['detail'], callbacks: CaregiverEventCallbacks) {
  if (type !== EventType.ACTION_PRESS) {
    if (type === EventType.DISMISSED) {
      log.info('Caregiver notification dismissed');
      callbacks.onDismiss?.();
    }
    return;
  }

  const pressActionId = detail.pressAction?.id;

  if (pressActionId === CAREGIVER_ACTION_TAKEN) {
    // Hasta Aldı
    const payload = parseCaregiverTakenPayload(detail.notification?.data);
    log.info('Caregiver tapped Hasta Aldı', payload);
    callbacks.onPatientTook?.(payload);
  } else if (pressActionId === CAREGIVER_ACTION_CALL) {
    // Ara
    log.info('Caregiver tapped Ara');
    callbacks.onCallPatient?.(asNonEmptyString(detail.notification?.data?.patientId));
  } else {
    log.warn('Caregiver unknown action press', { pressActionId });
  }
}

/**
 * Global background handler (mobile/index.ts) tarafindan cagrilan
 * arkaplan bakici eylem isleyicisi.
 */
export async function handleCaregiverBackgroundAction(
  pressActionId: string,
  data: unknown,
  // Yazıcı tembel yüklenir (arka plan başlangıcına Firebase yüklenmesin); test için değiştirilebilir.
  loadCaregiverService: () => Promise<
    Pick<typeof import('./caregiverService'), 'logMedicineTakenByCaregiver'>
  > = () => import('./caregiverService')
) {
  if (pressActionId === CAREGIVER_ACTION_TAKEN) {
    const { patientId, medicineName, doseTime, medicineId, reminderTimeId } =
      parseCaregiverTakenPayload(data);

    log.info('[BG] Caregiver tapped Hasta Aldı', {
      patientId,
      medicineName,
      doseTime,
      medicineId,
      reminderTimeId,
    });
    // Arka planda "aktif hasta" bilgisi yok: hasta kimliği olmayan (eski) yük yazılamaz.
    if (patientId) {
      const { logMedicineTakenByCaregiver } = await loadCaregiverService();
      await logMedicineTakenByCaregiver(
        patientId,
        medicineName,
        doseTime,
        medicineId,
        reminderTimeId
      );
    }
  } else if (pressActionId === CAREGIVER_ACTION_CALL) {
    const phone = (data as { patientPhone?: unknown } | null | undefined)?.patientPhone;
    log.info('[BG] Caregiver tapped Ara', { phone });
    if (typeof phone === 'string' && phone) {
      const { Linking } = await import('react-native');
      Linking.openURL(`tel:${phone}`).catch(() => {});
    }
  }
}
