/**
 * Caregiver Mode Hook
 *
 * Bakıcı yönetimi için React hook
 */

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { createScopedLogger } from '../utils/logger';
import type { CaregiverRelationship, CaregiverInvite } from '../types';
import {
  createCaregiverInvite,
  getCaregivers,
  removeCaregiver,
  updateCaregiverRelationship,
  getPendingInvites,
  cancelInvite,
  subscribeToCaregivers,
} from '../services/caregiverService';
import {
  subscribeToRequests,
  approveRequest as rtdbApproveRequest,
  rejectRequest as rtdbRejectRequest,
  cleanupPendingApprovals,
  type CaregiverRequest,
} from '../services/realtimeSync';
import { createQRCodeData } from '../services/qrCodeService';

const log = createScopedLogger('useCaregiver');

export interface UseCaregiverResult {
  // State
  caregivers: CaregiverRelationship[];
  pendingInvites: CaregiverInvite[];
  approvalRequests: CaregiverRequest[]; // Bakıcıdan gelen onay istekleri
  isLoading: boolean;

  // QR Code
  qrCodeData: string | null;
  showQRModal: boolean;

  // Actions
  createInvite: (
    email: string,
    permissions?: {
      canViewSchedule: boolean;
      canViewHistory: boolean;
      canReceiveAlerts: boolean;
    }
  ) => Promise<{ success: boolean; inviteCode?: string; error?: string }>;

  removeCaregiverRel: (relationshipId: string) => Promise<{ success: boolean }>;

  updatePermissions: (
    relationshipId: string,
    permissions: {
      canViewSchedule: boolean;
      canViewHistory: boolean;
      canReceiveAlerts: boolean;
    }
  ) => Promise<void>;

  cancelInviteRel: (inviteCode: string) => Promise<{ success: boolean }>;

  // Onay istekleri (hasta tarafında bakıcının isteklerini yanıtlama)
  approveCaregiverRequest: (requestId: string) => Promise<boolean>;
  rejectCaregiverRequest: (requestId: string) => Promise<boolean>;

  showQRCode: (inviteCode: string) => void;
  hideQRCode: () => void;

  refresh: () => Promise<void>;
}

/**
 * Bakıcı modu hook'u
 */
export function useCaregiver(): UseCaregiverResult {
  const { user } = useAuth();
  const [caregivers, setCaregivers] = useState<CaregiverRelationship[]>([]);
  const [pendingInvites, setPendingInvites] = useState<CaregiverInvite[]>([]);
  const [approvalRequests, setApprovalRequests] = useState<CaregiverRequest[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [qrCodeData, setQrCodeData] = useState<string | null>(null);
  const [showQRModal, setShowQRModal] = useState(false);

  const userId = user?.uid;

  // Süresi dolan istekleri temizle
  const cleanupExpired = useCallback(async () => {
    if (!userId) return;
    try {
      await cleanupPendingApprovals(userId);
    } catch (error) {
      log.error('Temizlik hatası', error);
    }
  }, [userId]);

  // Bakıcıları yükle
  const loadCaregivers = useCallback(async () => {
    if (!userId) return;

    setIsLoading(true);
    try {
      const data = await getCaregivers(userId);
      setCaregivers(data);
    } catch (error) {
      log.error('Bakıcılar yüklenemedi', error);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  // Bekleyen davetleri yükle
  const loadPendingInvites = useCallback(async () => {
    if (!userId) return;

    try {
      const data = await getPendingInvites(userId);
      setPendingInvites(data);
    } catch (error) {
      log.error('Davetler yüklenemedi', error);
    }
  }, [userId]);

  // Refresh
  const refresh = useCallback(async () => {
    await Promise.all([loadCaregivers(), loadPendingInvites()]);
  }, [loadCaregivers, loadPendingInvites]);

  // İlk yükleme
  useEffect(() => {
    loadCaregivers();
    loadPendingInvites();
  }, [loadCaregivers, loadPendingInvites]);

  // Real-time updates - caregivers
  useEffect(() => {
    if (!userId) return;

    const unsubscribe = subscribeToCaregivers(userId, data => {
      setCaregivers(data);
    });

    return () => {
      unsubscribe();
    };
  }, [userId]);

  // Real-time updates - approval requests (Firebase RTDB)
  useEffect(() => {
    if (!userId) return;

    // Önce süresi dolanları temizle
    cleanupExpired();

    // İstekleri dinle
    const unsubscribe = subscribeToRequests(userId, requests => {
      // Sadece pending olanları göster
      const pending = requests.filter(r => r.status === 'pending');
      setApprovalRequests(pending);
    });

    return () => {
      unsubscribe();
    };
  }, [userId, cleanupExpired]);

  // Davet oluştur
  const createInvite = useCallback(
    async (
      email: string,
      permissions = {
        canViewSchedule: true,
        canViewHistory: true,
        canReceiveAlerts: true,
      }
    ) => {
      if (!userId) {
        return { success: false, error: 'Oturum açmanız gerekiyor' };
      }

      const result = await createCaregiverInvite(
        userId,
        user?.displayName || 'Hasta',
        email,
        permissions
      );

      if (result.success && result.inviteCode) {
        // Davet listesini yenile
        await loadPendingInvites();
      }

      return result;
    },
    [userId, user?.displayName, loadPendingInvites]
  );

  // Bakıcı kaldır
  const removeCaregiverRel = useCallback(
    async (relationshipId: string) => {
      const result = await removeCaregiver(relationshipId);

      if (result.success) {
        // Listeyi yenile
        await loadCaregivers();
      }

      return result;
    },
    [loadCaregivers]
  );

  // Yetkileri güncelle
  const updatePermissions = useCallback(
    async (
      relationshipId: string,
      permissions: {
        canViewSchedule: boolean;
        canViewHistory: boolean;
        canReceiveAlerts: boolean;
      }
    ) => {
      await updateCaregiverRelationship(relationshipId, permissions);
      // Listeyi yenile
      await loadCaregivers();
    },
    [loadCaregivers]
  );

  // Davet iptal
  const cancelInviteRel = useCallback(
    async (inviteCode: string) => {
      const result = await cancelInvite(inviteCode);

      if (result.success) {
        // Listeyi yenile
        await loadPendingInvites();
      }

      return result;
    },
    [loadPendingInvites]
  );

  // Bakıcı onay isteğini onayla
  const approveCaregiverRequest = useCallback(
    async (requestId: string) => {
      if (!userId) return false;

      try {
        const success = await rtdbApproveRequest(userId, requestId);
        if (success) {
          log.info('İstek onaylandı', { requestId });
        }
        return success;
      } catch (error) {
        log.error('Onay hatası', error);
        return false;
      }
    },
    [userId]
  );

  // Bakıcı onay isteğini reddet
  const rejectCaregiverRequest = useCallback(
    async (requestId: string) => {
      if (!userId) return false;

      try {
        const success = await rtdbRejectRequest(userId, requestId);
        if (success) {
          log.info('İstek reddedildi', { requestId });
        }
        return success;
      } catch (error) {
        log.error('Reddetme hatası', error);
        return false;
      }
    },
    [userId]
  );

  // QR kod göster
  const showQRCode = useCallback((inviteCode: string) => {
    const qrData = createQRCodeData(inviteCode);
    setQrCodeData(qrData);
    setShowQRModal(true);
  }, []);

  // QR kod gizle
  const hideQRCode = useCallback(() => {
    setShowQRModal(false);
    setQrCodeData(null);
  }, []);

  return {
    caregivers,
    pendingInvites,
    approvalRequests,
    isLoading,
    qrCodeData,
    showQRModal,
    createInvite,
    removeCaregiverRel,
    updatePermissions,
    cancelInviteRel,
    approveCaregiverRequest,
    rejectCaregiverRequest,
    showQRCode,
    hideQRCode,
    refresh,
  };
}
