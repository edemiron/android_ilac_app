/**
 * Uygulama açıkken gelen "ilacını aldı" push'u: hasta geçmiş iznini kapattıysa doz kaydı
 * dinlenemez; dozun alındığını yalnız bu mesaj söyler, kurulu bildirimi o iptal etmeli.
 */
import React from 'react';
import { render } from '@testing-library/react-native';
import { CaregiverEventBridge } from '../../components/CaregiverEventBridge';
import { setupCaregiverMessageListener } from '../../services/caregiverNotificationService';
import { triggerCaregiverLiveAlert } from '../../services/caregiverLiveAlertService';
import { cancelWatchForTakenDose } from '../../services/caregiverWatchScheduler';

jest.mock('react-native', () => ({
  Linking: { openURL: jest.fn() },
  AppState: { currentState: 'active', addEventListener: () => ({ remove: jest.fn() }) },
}));
jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  getDocs: jest.fn().mockResolvedValue({ docs: [] }),
  onSnapshot: jest.fn(() => jest.fn()),
}));
jest.mock('../../config/firebase', () => ({ db: {}, auth: { currentUser: null } }));
jest.mock('../../contexts/AuthContext', () => ({ useAuth: () => ({ user: null }) }));
jest.mock('../../contexts/AlertContext', () => ({ useAlert: () => ({ showAlert: jest.fn() }) }));
jest.mock('../../stores/medicineStore', () => ({ useMedicineStore: { getState: jest.fn() } }));
jest.mock('../../utils/notifications', () => ({ dismissNotification: jest.fn() }));
jest.mock('../../hooks/useCaregiverRealtimeWatcher', () => ({
  useCaregiverRealtimeWatcher: jest.fn(),
}));
jest.mock('../../hooks/usePatientRemoteReminderWatcher', () => ({
  usePatientRemoteReminderWatcher: jest.fn(),
}));
jest.mock('../../hooks/useUserTimeZoneSync', () => ({ useUserTimeZoneSync: jest.fn() }));
jest.mock('../../services/caregiverEventHandler', () => ({ useCaregiverEventHandler: jest.fn() }));
jest.mock('../../services/caregiverService', () => ({}));
jest.mock('../../services/caregiverNotificationService', () => ({
  setupCaregiverNotifications: jest.fn(),
  setupCaregiverMessageListener: jest.fn(() => jest.fn()),
}));
jest.mock('../../services/caregiverLiveAlertService', () => ({
  triggerCaregiverLiveAlert: jest.fn(),
  isAlertDismissed: jest.fn(() => false),
}));
jest.mock('../../services/caregiverWatchScheduler', () => ({
  syncCaregiverWatchSchedules: jest.fn(),
  cancelWatchForTakenDose: jest.fn().mockResolvedValue(undefined),
}));

describe('CaregiverEventBridge — uygulama açıkken gelen push', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('mesajı kurulu bildirim iptaline iletir; doz mesajı SOS uyarısı açmaz', () => {
    render(<CaregiverEventBridge />);
    const onMessage = (setupCaregiverMessageListener as jest.Mock).mock.calls[0][0];
    const data = { type: 'caregiver_alert', status: 'taken', patientId: 'p1' };

    onMessage({ data });

    expect(cancelWatchForTakenDose).toHaveBeenCalledWith(data);
    expect(triggerCaregiverLiveAlert).not.toHaveBeenCalled();
  });

  it('SOS mesajı eskisi gibi canlı uyarı açar', () => {
    render(<CaregiverEventBridge />);
    const onMessage = (setupCaregiverMessageListener as jest.Mock).mock.calls[0][0];

    onMessage({ data: { type: 'emergency_sos', alertId: 'a1', patientId: 'p1' } });

    expect(triggerCaregiverLiveAlert).toHaveBeenCalledWith(
      expect.objectContaining({ alertId: 'a1', status: 'sos' })
    );
  });
});
