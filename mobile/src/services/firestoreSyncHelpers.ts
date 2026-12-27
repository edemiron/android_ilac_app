/**
 * firestoreSync — pure batch + collection helpers.
 *
 * Sprint 8.2: firestoreSync.ts (552 satir) batch logic pure helper'lara
 * bolundu. I/O (writeBatch commit) service dosyasinda kalmaya devam ediyor.
 */

/**
 * Firestore batch islem limiti (Google kurali).
 */
export const FIRESTORE_BATCH_LIMIT = 500;

/**
 * Collection isimleri (Firestore path tutarliligi icin tek kaynak).
 */
export const COLLECTIONS = {
  USERS: 'users',
  MEDICINES: 'medicines',
  REMINDER_TIMES: 'reminderTimes',
  MEDICINE_LOGS: 'medicineLogs',
  SETTINGS: 'settings',
} as const;

/**
 * Sprint 9.1: Firestore path sabitleri (db'siz — pure helper).
 * userId -> path builder'lari tek kaynaktan yonetir.
 */
export const SETTINGS_DOCUMENT_ID = 'userSettings';

import { collection as firestoreCollection, doc as firestoreDoc } from 'firebase/firestore';

// =============================================================================
// Sprint 12.3: Generic Firestore ref abstraction (test edilebilir).
// Bu fonksiyonlar db instance'a bagimli degil — collection/doc mock'lanabilir.
// Sprint 11.1'de test'te Firebase mock ile auth init hatasi vardi; bu generic
// wrapper'lar mock-friendly API saglar.
// =============================================================================

import type { Firestore } from 'firebase/firestore';

/**
 * Collection reference (Sprint 12.3 generic abstraction).
 * dbInstance: Firestore db (mock-friendly).
 */
export function buildMedicinesCollectionRef(dbInstance: Firestore, userId: string) {
  return firestoreCollection(dbInstance, COLLECTIONS.USERS, userId, COLLECTIONS.MEDICINES);
}

/**
 * Reminder times collection reference (Sprint 12.3).
 */
export function buildReminderTimesCollectionRef(dbInstance: Firestore, userId: string) {
  return firestoreCollection(dbInstance, COLLECTIONS.USERS, userId, COLLECTIONS.REMINDER_TIMES);
}

/**
 * Medicine logs collection reference (Sprint 12.3).
 */
export function buildMedicineLogsCollectionRef(dbInstance: Firestore, userId: string) {
  return firestoreCollection(dbInstance, COLLECTIONS.USERS, userId, COLLECTIONS.MEDICINE_LOGS);
}

/**
 * Settings document reference (Sprint 12.3).
 */
/**
 * Silme kayitlari (tombstone) dokumani: `users/{uid}/meta/deletions`.
 *
 * ⚠️ v1.7.8 — Bunun NIYE gerektigi: merge BIRLESIM oldugu ve silme icin
 * hicbir temsil olmadigi icin bir cihazda silinen ilac diger cihazda hayatta
 * kaliyor, buluta geri yaziliyor ve ilk cihaza ALARMLARIYLA geri geliyordu.
 * Ayrintili zincir: src/domain/deletions.ts dosya basi.
 *
 * Guvenlik kurallari: `users/{userId}/{allSubcollections=**}` zaten yalnizca
 * sahibine acik, ek kural gerekmez.
 */
export function buildDeletionsDocRef(dbInstance: Firestore, userId: string) {
  return firestoreDoc(dbInstance, COLLECTIONS.USERS, userId, 'meta', 'deletions');
}

export function buildSettingsDocRef(dbInstance: Firestore, userId: string) {
  return firestoreDoc(
    dbInstance,
    COLLECTIONS.USERS,
    userId,
    COLLECTIONS.SETTINGS,
    SETTINGS_DOCUMENT_ID
  );
}
