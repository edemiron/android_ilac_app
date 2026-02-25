/**
 * Firebase Realtime Database Config
 * Gerçek zamanlı veri senkronizasyonu için
 */

import { getDatabase } from '@react-native-firebase/database';
import { getAuth } from '@react-native-firebase/auth';
import { createScopedLogger } from '../utils/logger';

const log = createScopedLogger('FirebaseRTDB');

let database: ReturnType<typeof getDatabase> | null = null;

/**
 * Firebase Realtime Database instance al
 */
export function getRTDB(): ReturnType<typeof getDatabase> {
  if (!database) {
    database = getDatabase();
    log.debug('Realtime Database initialized');
  }
  return database;
}

/**
 * Mevcut kullanıcının UID'sini al
 */
export function getCurrentUserId(): string | null {
  const auth = getAuth();
  return auth.currentUser?.uid || null;
}

/**
 * Realtime DB path prefix
 */
export const RTDB_PATHS = {
  CAREGIVERS: 'caregivers',
  REQUESTS: 'requests',
  LOGS: 'logs',
} as const;
