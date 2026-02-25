/**
 * ApprovalFlow Service - Onay Akışı Yönetimi
 *
 * Bakıcının yaptığı kritik işlemler (ilaç ekleme/silme)
 * için hasta onayı gerektiren sistem.
 */

import { createScopedLogger } from '../utils/logger';
import { createApprovalRequest, respondToRequest, cleanupExpiredRequests } from './realtimeSync';
import { getCurrentUserId } from '../config/realtimeDatabase';
import notifee, { AndroidImportance } from '@notifee/react-native';

const log = createScopedLogger('ApprovalFlow');

const APPROVAL_TIMEOUT_MS = 5 * 60 * 1000; // 5 dakika

export interface ApprovalResult {
  success: boolean;
  requestId?: string;
  error?: string;
}

/**
 * İlaç ekleme onayı iste
 */
export async function requestAddMedicineApproval(
  patientId: string,
  patientName: string,
  medicineData: {
    name: string;
    dosage: string;
    times: string[];
  }
): Promise<ApprovalResult> {
  try {
    const caregiverId = getCurrentUserId();
    if (!caregiverId) {
      return { success: false, error: 'Oturum açık değil' };
    }

    const requestId = await createApprovalRequest(patientId, {
      type: 'add_medicine',
      medicineId: `temp_${Date.now()}`,
      medicineData,
      requesterId: caregiverId,
      requesterName: 'Bakıcı',
      patientId,
    });

    if (!requestId) {
      return { success: false, error: 'İstek oluşturulamadı' };
    }

    // Hasta için bildirim gönder
    await sendApprovalRequestNotification(patientName, medicineData.name, 'ekleme');

    log.debug('İlaç ekleme onayı istendi', { patientId, requestId });
    return { success: true, requestId };
  } catch (error) {
    log.error('Onay isteği hatası', error);
    return { success: false, error: 'İstek oluşturulamadı' };
  }
}

/**
 * İlaç silme onayı iste
 */
export async function requestDeleteMedicineApproval(
  patientId: string,
  patientName: string,
  medicineName: string
): Promise<ApprovalResult> {
  try {
    const caregiverId = getCurrentUserId();
    if (!caregiverId) {
      return { success: false, error: 'Oturum açık değil' };
    }

    const requestId = await createApprovalRequest(patientId, {
      type: 'delete_medicine',
      medicineId: `temp_${Date.now()}`,
      medicineData: { name: medicineName },
      requesterId: caregiverId,
      requesterName: 'Bakıcı',
      patientId,
    });

    if (!requestId) {
      return { success: false, error: 'İstek oluşturulamadı' };
    }

    // Hasta için bildirim gönder
    await sendApprovalRequestNotification(patientName, medicineName, 'silme');

    log.debug('İlaç silme onayı istendi', { patientId, requestId });
    return { success: true, requestId };
  } catch (error) {
    log.error('Onay isteği hatası', error);
    return { success: false, error: 'İstek oluşturulamadı' };
  }
}

/**
 * Onay isteğine yanıt ver
 */
export async function approveRequest(patientId: string, requestId: string): Promise<boolean> {
  try {
    const success = await respondToRequest(patientId, requestId, true);

    if (success) {
      // Bakıcıya bildirim gönder
      await notifyCaregiverRequestApproved(patientId);
    }

    log.debug('Onay verildi', { patientId, requestId });
    return success;
  } catch (error) {
    log.error('Onay verme hatası', error);
    return false;
  }
}

/**
 * Onay isteğini reddet
 */
export async function rejectRequest(patientId: string, requestId: string): Promise<boolean> {
  try {
    const success = await respondToRequest(patientId, requestId, false);

    if (success) {
      // Bakıcıya bildirim gönder
      await notifyCaregiverRequestRejected(patientId);
    }

    log.debug('Onay reddedildi', { patientId, requestId });
    return success;
  } catch (error) {
    log.error('Onay reddetme hatası', error);
    return false;
  }
}

/**
 * Süresi dolan istekleri temizle
 */
export async function cleanupPendingApprovals(patientId: string): Promise<void> {
  await cleanupExpiredRequests(patientId);
}

// ============ Bildirimler ============

async function sendApprovalRequestNotification(
  patientName: string,
  medicineName: string,
  action: string
): Promise<void> {
  try {
    await notifee.displayNotification({
      id: 'approval-request',
      title: `⏳ ${action === 'ekleme' ? 'İlaç Eklendi' : 'İlaç Silindi'}`,
      body: `${patientName} için "${medicineName}" ${action} onayınız bekliyor.`,
      android: {
        channelId: 'medicine-reminders-v4',
        importance: AndroidImportance.HIGH,
        pressAction: { id: 'default' },
        actions: [
          { title: 'Onayla', pressAction: { id: 'approve' } },
          { title: 'Reddet', pressAction: { id: 'reject' } },
        ],
      },
    });
  } catch (error) {
    log.error('Bildirim gönderme hatası', error);
  }
}

async function notifyCaregiverRequestApproved(patientId: string): Promise<void> {
  try {
    await notifee.displayNotification({
      id: 'caregiver-notification',
      title: '✅ Onaylandı',
      body: 'İlaç ekleme/silme isteğiniz onaylandı.',
      android: {
        channelId: 'medicine-reminders-v4',
        importance: AndroidImportance.DEFAULT,
      },
    });
  } catch (error) {
    log.error('Bildirim gönderme hatası', error);
  }
}

async function notifyCaregiverRequestRejected(patientId: string): Promise<void> {
  try {
    await notifee.displayNotification({
      id: 'caregiver-notification',
      title: '❌ Reddedildi',
      body: 'İlaç ekleme/silme isteğiniz reddedildi.',
      android: {
        channelId: 'medicine-reminders-v4',
        importance: AndroidImportance.DEFAULT,
      },
    });
  } catch (error) {
    log.error('Bildirim gönderme hatası', error);
  }
}
