/**
 * Bakıcının canlı dinleyicisi: yeni doz uyarı verir, topluca yüklenen eski dozlar vermez.
 */
import { act, renderHook } from '@testing-library/react-native';

type Snapshot = { docs: unknown[]; docChanges: () => unknown[] };
const mockListeners: ((snapshot: Snapshot) => void)[] = [];
jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  getDocs: jest.fn().mockResolvedValue({ forEach: () => undefined, docs: [] }),
  onSnapshot: (_ref: unknown, next: (snapshot: Snapshot) => void) => {
    mockListeners.push(next);
    return jest.fn();
  },
}));
jest.mock('../../config/firebase', () => ({ db: {} }));
jest.mock('react-native', () => ({
  AppState: { currentState: 'active', addEventListener: () => ({ remove: jest.fn() }) },
}));
const mockAlert = jest.fn();
jest.mock('../../services/caregiverLiveAlertService', () => ({
  triggerCaregiverLiveAlert: (...a: unknown[]) => mockAlert(...a),
}));

import { useCaregiverRealtimeWatcher } from '../../hooks/useCaregiverRealtimeWatcher';
import type { PatientInfo } from '../../types';

const HOUR = 60 * 60 * 1000;
const added = (id: string, ageMs: number) => ({
  type: 'added',
  doc: {
    id,
    data: () => ({
      status: 'taken',
      medicineName: 'Parol',
      takenAt: new Date(Date.now() - ageMs).toISOString(),
    }),
  },
});

it('30 günlük kayıt topluca gelince yalnız yeni doz için uyarır', async () => {
  const patients = [{ id: 'p1', name: 'Ayşe' }] as unknown as PatientInfo[];
  renderHook(() => useCaregiverRealtimeWatcher(patients, true));
  const emit = mockListeners[mockListeners.length - 1];
  await act(async () => emit({ docs: [], docChanges: () => [] }));
  const old = Array.from({ length: 30 }, (_, day) => added(`eski-${day}`, (day + 2) * 24 * HOUR));
  await act(async () => emit({ docs: [], docChanges: () => [...old, added('yeni', HOUR / 60)] }));
  expect(mockAlert.mock.calls.map(([alert]) => alert.alertId)).toEqual(['yeni']);
});
