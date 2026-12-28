/**
 * Bakıcının uygulaması açıkken hastanın verisindeki her değişiklik, telefona kurulu
 * "İlaç saati geldi" bildirimlerini yeniden eşitlemeli (alınan / kapatılan doz iptal olsun).
 */
import { act, renderHook } from '@testing-library/react-native';
import { onSnapshot } from 'firebase/firestore';
import { useCaregiverRealtimeWatcher } from '../../hooks/useCaregiverRealtimeWatcher';
import { triggerCaregiverLiveAlert } from '../../services/caregiverLiveAlertService';
import { syncCaregiverWatchSchedules } from '../../services/caregiverWatchScheduler';

let mockChangeAppState: (state: string) => void;
jest.mock('react-native', () => ({
  AppState: {
    currentState: 'active',
    addEventListener: (_type: string, handler: (state: string) => void) => {
      mockChangeAppState = handler;
      return { remove: jest.fn() };
    },
  },
}));
jest.mock('firebase/firestore', () => ({
  collection: jest.fn((_db, ...path: string[]) => path.join('/')),
  onSnapshot: jest.fn(),
}));
jest.mock('../../config/firebase', () => ({ db: {} }));
jest.mock('../../services/caregiverLiveAlertService', () => ({
  triggerCaregiverLiveAlert: jest.fn(),
}));
jest.mock('../../services/caregiverWatchScheduler', () => ({
  syncCaregiverWatchSchedules: jest.fn().mockResolvedValue(undefined),
}));

type Row = { id: string } & Record<string, unknown>;
type Listener = { next: (snapshot: unknown) => void; error: (e: Error) => void; stop: jest.Mock };

const PATIENT = { id: 'p1', name: 'Ayşe' };
const listeners = new Map<string, Listener>();

const emit = (name: string, rows: Row[], changed: Row[] = rows) => {
  const docs = rows.map(row => ({ id: row.id, data: () => row }));
  act(() =>
    listeners.get(`users/p1/${name}`)!.next({
      docs,
      forEach: (visit: (doc: unknown) => void) => docs.forEach(visit),
      docChanges: () =>
        changed.map(row => ({ type: 'added', doc: { id: row.id, data: () => row } })),
    })
  );
};

describe('useCaregiverRealtimeWatcher', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    listeners.clear();
    (onSnapshot as jest.Mock).mockImplementation((path, next, error) => {
      const stop = jest.fn();
      listeners.set(path, { next, error, stop });
      return stop;
    });
  });

  const mount = () => {
    const patients = [PATIENT] as never;
    return renderHook(() => useCaregiverRealtimeWatcher(patients));
  };

  it.each(['medicines', 'reminderTimes', 'medicineLogs'])(
    '%s değişince hastanın bildirimlerini yeniden eşitler',
    name => {
      mount();
      expect(syncCaregiverWatchSchedules).not.toHaveBeenCalled();

      emit(name, [{ id: 'kayit' }]);
      expect(syncCaregiverWatchSchedules).toHaveBeenCalledTimes(1);

      emit(name, [{ id: 'kayit' }, { id: 'yeni' }], [{ id: 'yeni' }]);
      expect(syncCaregiverWatchSchedules).toHaveBeenCalledTimes(2);
      expect(syncCaregiverWatchSchedules).toHaveBeenLastCalledWith([PATIENT]);
    }
  );

  it('arka planda durur, öne gelince yeniden dinler', () => {
    mount();
    const stops = [...listeners.values()].map(({ stop }) => stop);
    expect(stops).toHaveLength(3);

    act(() => mockChangeAppState('background'));
    stops.forEach(stop => expect(stop).toHaveBeenCalledTimes(1));

    listeners.clear();
    act(() => mockChangeAppState('active'));
    expect(listeners.size).toBe(3);
  });

  it('yeni alınan dozda canlı uyarı güncel ilaç adıyla çıkar, geçmiş kayıtta çıkmaz', async () => {
    mount();
    emit('medicines', [{ id: 'med-1', name: 'Eski ad' }]);
    emit('medicineLogs', [{ id: 'gecmis', medicineId: 'med-1', status: 'taken' }]);
    expect(triggerCaregiverLiveAlert).not.toHaveBeenCalled();

    emit('medicines', [{ id: 'med-1', name: 'Yeni ad' }]);
    emit('medicineLogs', [{ id: 'yeni', medicineId: 'med-1', status: 'taken' }]);
    expect(triggerCaregiverLiveAlert).toHaveBeenCalledTimes(1);
    expect(triggerCaregiverLiveAlert).toHaveBeenCalledWith(
      expect.objectContaining({ alertId: 'yeni', medicineName: 'Yeni ad', status: 'taken' })
    );
  });

  it('hasta program iznini kapattıysa doz uyarıları çalışmaya devam eder', () => {
    mount();
    listeners.get('users/p1/medicines')!.error(new Error('permission-denied'));
    listeners.get('users/p1/reminderTimes')!.error(new Error('permission-denied'));

    emit('medicineLogs', []);
    emit('medicineLogs', [{ id: 'yeni', status: 'taken', medicineName: 'Aspirin' }]);
    expect(triggerCaregiverLiveAlert).toHaveBeenCalledTimes(1);
  });

  // Hasta eşitleme iznini sonradan verince telefonda biriken 30 günlük kayıt topluca yazılır.
  it('topluca yüklenen eski dozlar için uyarmaz, yeni doz için uyarır', () => {
    const DAY = 24 * 60 * 60 * 1000;
    const taken = (id: string, ageMs: number) => ({
      id,
      status: 'taken',
      medicineName: 'Parol',
      takenAt: new Date(Date.now() - ageMs).toISOString(),
    });
    mount();
    emit('medicineLogs', []);
    const old = Array.from({ length: 30 }, (_, day) => taken(`eski-${day}`, (day + 2) * DAY));
    emit('medicineLogs', [...old, taken('yeni', 60_000)]);

    const alerted = (triggerCaregiverLiveAlert as jest.Mock).mock.calls.map(
      ([alert]) => alert.alertId
    );
    expect(alerted).toEqual(['yeni']);
  });
});
