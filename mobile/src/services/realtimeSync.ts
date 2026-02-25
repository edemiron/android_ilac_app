/**
 * RealtimeSync Service - Gerçek Zamanlı Veri Senkronizasyonu
 *
 * Firebase Realtime DB kullanarak hasta ve bakıcı arasında
 * gerçek zamanlı veri paylaşımı sağlar.
 */

import {
  ref,
  set,
  get,
  onValue,
  off,
  push,
  update,
  serverTimestamp,
} from '@react-native-firebase/database';
import { getRTDB, RTDB_PATHS } from '../config/realtimeDatabase';
import { createScopedLogger } from '../utils/logger';

const log = createScopedLogger('RealtimeSync');

// ============ Type Definitions ============

export interface CaregiverInfo {
  uid: string;
  displayName: string;
  permission: 'full' | 'partial_approval' | 'view_only';
  status: 'pending' | 'active' | 'rejected';
  createdAt: number;
  lastSeen?: number;
}

export interface CaregiverRequest {
  id?: string;
  type: 'add_medicine' | 'delete_medicine';
  medicineId: string;
  medicineData?: Record<string, unknown>;
  requesterId: string;
  requesterName: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: number;
  expiresAt: number; // 5 dakika sonra
  patientId: string;
}

export interface CaregiverLog {
  id?: string;
  medicineId: string;
  action: 'taken' | 'skipped' | 'missed' | 'snoozed';
  timestamp: number;
  caregiverId?: string;
  details?: string;
}

// ============ Helper Functions ============

function getPatientPath(patientId: string): string {
  return `${RTDB_PATHS.CAREGIVERS}/${patientId}`;
}

function getCaregiversPath(patientId: string): string {
  return `${getPatientPath(patientId)}/caregivers`;
}

function getRequestsPath(patientId: string): string {
  return `${getPatientPath(patientId)}/requests`;
}

function getLogsPath(patientId: string): string {
  return `${getPatientPath(patientId)}/logs`;
}

// ============ Patient Functions ============

/**
 * Bakıcı ekle (hasta tarafında)
 */
export async function addCaregiverToPatient(
  patientId: string,
  caregiver: CaregiverInfo
): Promise<boolean> {
  try {
    const db = getRTDB();
    const path = `${getCaregiversPath(patientId)}/${caregiver.uid}`;
    await set(ref(db, path), {
      ...caregiver,
      lastSeen: serverTimestamp() as unknown as number,
    });
    log.debug('Bakıcı eklendi', { patientId, caregiverId: caregiver.uid });
    return true;
  } catch (error) {
    log.error('Bakıcı ekleme hatası', error);
    return false;
  }
}

/**
 * Bakıcıları dinle (hasta tarafında)
 */
export function subscribeToCaregivers(
  patientId: string,
  callback: (caregivers: CaregiverInfo[]) => void
): () => void {
  const db = getRTDB();
  const caregiversRef = ref(db, getCaregiversPath(patientId));

  const listener = onValue(caregiversRef, snapshot => {
    const data = snapshot.val();
    if (data) {
      const caregivers = Object.entries(data).map(([uid, value]) => ({
        uid,
        ...(value as Omit<CaregiverInfo, 'uid'>),
      }));
      callback(caregivers);
    } else {
      callback([]);
    }
  });

  return () => off(caregiversRef);
}

// ============ Request Functions ============

/**
 * Onay isteği oluştur (bakıcı tarafından)
 */
export async function createApprovalRequest(
  patientId: string,
  request: Omit<CaregiverRequest, 'id' | 'createdAt' | 'expiresAt' | 'status'>
): Promise<string | null> {
  try {
    const db = getRTDB();
    const requestsRef = ref(db, getRequestsPath(patientId));
    const newRequestRef = push(requestsRef);

    const now = Date.now();
    const expiresAt = now + 5 * 60 * 1000; // 5 dakika

    await set(newRequestRef, {
      ...request,
      status: 'pending',
      createdAt: now,
      expiresAt,
    });

    log.debug('Onay isteği oluşturuldu', { patientId, type: request.type });
    return newRequestRef.key;
  } catch (error) {
    log.error('Onay isteği oluşturma hatası', error);
    return null;
  }
}

/**
 * Onay isteğini onayla veya reddet
 */
export async function respondToRequest(
  patientId: string,
  requestId: string,
  approved: boolean
): Promise<boolean> {
  try {
    const db = getRTDB();
    const requestRef = ref(db, `${getRequestsPath(patientId)}/${requestId}`);

    await update(requestRef, {
      status: approved ? 'approved' : 'rejected',
      respondedAt: Date.now(),
    });

    log.debug('Onay isteği yanıtlandı', { patientId, requestId, approved });
    return true;
  } catch (error) {
    log.error('Onay isteği yanıtlama hatası', error);
    return false;
  }
}

/**
 * Süresi dolan istekleri temizle
 */
export async function cleanupExpiredRequests(patientId: string): Promise<void> {
  try {
    const db = getRTDB();
    const requestsRef = ref(db, getRequestsPath(patientId));
    const snapshot = await get(requestsRef);

    if (!snapshot.exists()) return;

    const data = snapshot.val();
    const now = Date.now();
    const updates: Record<string, null> = {};

    Object.entries(data).forEach(([key, value]) => {
      const request = value as CaregiverRequest;
      if (request.status === 'pending' && request.expiresAt < now) {
        updates[key] = null;
      }
    });

    if (Object.keys(updates).length > 0) {
      await update(requestsRef, updates);
      log.debug('Süresi dolan istekler temizlendi', { count: Object.keys(updates).length });
    }
  } catch (error) {
    log.error('Temizlik hatası', error);
  }
}

/**
 * İstekleri dinle
 */
export function subscribeToRequests(
  patientId: string,
  callback: (requests: CaregiverRequest[]) => void
): () => void {
  const db = getRTDB();
  const requestsRef = ref(db, getRequestsPath(patientId));

  const listener = onValue(requestsRef, snapshot => {
    const data = snapshot.val();
    if (data) {
      const requests = Object.entries(data).map(([key, value]) => ({
        id: key,
        ...(value as Omit<CaregiverRequest, 'id'>),
      }));
      callback(requests);
    } else {
      callback([]);
    }
  });

  return () => off(requestsRef);
}

// ============ Log Functions ============

/**
 * İlaç alma logu ekle
 */
export async function addMedicineLog(
  patientId: string,
  logEntry: Omit<CaregiverLog, 'id' | 'timestamp'>
): Promise<string | null> {
  try {
    const db = getRTDB();
    const logsRef = ref(db, getLogsPath(patientId));
    const newLogRef = push(logsRef);

    await set(newLogRef, {
      ...logEntry,
      timestamp: Date.now(),
    });

    return newLogRef.key;
  } catch (error) {
    log.error('Log ekleme hatası', error);
    return null;
  }
}

/**
 * Logları dinle
 */
export function subscribeToLogs(
  patientId: string,
  callback: (logs: CaregiverLog[]) => void
): () => void {
  const db = getRTDB();
  const logsRef = ref(db, getLogsPath(patientId));

  const listener = onValue(logsRef, snapshot => {
    const data = snapshot.val();
    if (data) {
      const logs = Object.entries(data)
        .map(([key, value]) => ({
          id: key,
          ...(value as Omit<CaregiverLog, 'id'>),
        }))
        .sort((a, b) => b.timestamp - a.timestamp); // En yeni önce
      callback(logs);
    } else {
      callback([]);
    }
  });

  return () => off(logsRef);
}

// ============ Connection Status ============

/**
 * Bağlantı durumunu kontrol et
 */
export function subscribeToConnection(callback: (connected: boolean) => void): () => void {
  const db = getRTDB();
  const connectedRef = ref(db, '.info/connected');

  const listener = onValue(connectedRef, snapshot => {
    callback(snapshot.val() === true);
  });

  return () => off(connectedRef);
}
