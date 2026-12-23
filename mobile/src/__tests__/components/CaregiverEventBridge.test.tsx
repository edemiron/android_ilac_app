/**
 * Uygulama açıkken gelen "ilacını aldı" push'u: hasta geçmiş iznini kapattıysa doz kaydı
 * dinlenemez; dozun alındığını yalnız bu mesaj söyler, kurulu bildirimi o iptal etmeli.
 */
import React from 'react';
import { Linking } from 'react-native';
import { act, render } from '@testing-library/react-native';
import { CaregiverEventBridge } from '../../components/CaregiverEventBridge';
import { setupCaregiverMessageListener } from '../../services/caregiverNotificationService';
import { triggerCaregiverLiveAlert } from '../../services/caregiverLiveAlertService';
import {
  cancelFormerPatientWatches,
  cancelWatchForTakenDose,
} from '../../services/caregiverWatchScheduler';
import { useCaregiverEventHandler } from '../../services/caregiverEventHandler';
import {
  getPatientPhoneNumber,
  subscribeToPatientsForCaregiver,
} from '../../services/caregiverService';
import { auth } from '../../config/firebase';

jest.mock('react-native', () => ({
  Linking: { openURL: jest.fn(), canOpenURL: jest.fn().mockResolvedValue(true) },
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
jest.mock('../../services/caregiverService', () => ({
  getPatientsForCaregiver: jest.fn().mockResolvedValue([]),
  getPatientPhoneNumber: jest.fn().mockResolvedValue('+90 555 000 00 00'),
  subscribeToPatientsForCaregiver: jest.fn(() => jest.fn()),
}));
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
  cancelFormerPatientWatches: jest.fn().mockResolvedValue(undefined),
}));

describe('CaregiverEventBridge — hasta listesi değişince', () => {
  afterEach(() => {
    Object.assign(auth, { currentUser: null });
  });

  it('son hasta da ayrılsa, ilişkisi biten hastanın bildirimleri temizlenir', () => {
    Object.assign(auth, { currentUser: { uid: 'bakici' } });
    render(<CaregiverEventBridge />);
    const [caregiverId, onChange] = (subscribeToPatientsForCaregiver as jest.Mock).mock.calls[0];

    act(() => onChange([]));

    expect(caregiverId).toBe('bakici');
    expect(cancelFormerPatientWatches).toHaveBeenCalledWith('bakici');
  });
});

describe('CaregiverEventBridge — bildirimdeki "Ara" düğmesi', () => {
  it('hiç hasta seçili olmasa da bildirimin hastasını arar', async () => {
    render(<CaregiverEventBridge />);
    const { onCallPatient } = (useCaregiverEventHandler as jest.Mock).mock.lastCall[0];

    await act(() => onCallPatient('p2'));

    expect(getPatientPhoneNumber).toHaveBeenCalledWith('p2');
    expect(Linking.openURL).toHaveBeenCalledWith('tel:+905550000000');
  });
});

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
