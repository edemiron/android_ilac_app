/**
 * Ön plan eşitlemesi: widget, kaçan dozlar ve kalıcı bildirim uygulamayla eşit kalır.
 * Uygulamada widget'ı yenileyen TEK yer burasıdır; yenilenmezse widget alınmış dozu bekliyor gösterir.
 */
import { act, renderHook } from '@testing-library/react-native';
import { createMedicine, createMedicineLog, createReminderTime } from '../../helpers/factories';

type AppStateListener = (state: string) => void;
const mockListeners = new Set<AppStateListener>();
jest.mock('react-native', () => ({
  AppState: {
    currentState: 'active',
    addEventListener: (_event: string, listener: AppStateListener) => {
      mockListeners.add(listener);
      return { remove: () => mockListeners.delete(listener) };
    },
  },
  NativeModules: {},
  Platform: { OS: 'android' },
  StyleSheet: { create: <T,>(styles: T): T => styles, flatten: <T,>(style: T): T => style },
}));

const mockRefreshWidget = jest.fn();
jest.mock('../../../services/widgetService', () => ({
  refreshWidget: () => mockRefreshWidget(),
}));
const mockShowPersistent = jest.fn(() => Promise.resolve());
const mockDismissPersistent = jest.fn();
jest.mock('../../../utils/persistentNotification', () => ({
  checkAndShowPersistentNotifications: (...args: unknown[]) => mockShowPersistent(...(args as [])),
  dismissAllPersistentNotifications: () => mockDismissPersistent(),
}));

import { useForegroundSync } from '../../../screens/HomeScreen/hooks/useForegroundSync';
import { useMedicineStore } from '../../../stores/medicineStore';

const mockMarkMissed = jest.fn();
const initialState = useMedicineStore.getState();

const emit = (state: 'active' | 'background' | 'inactive') =>
  act(() => {
    mockListeners.forEach(listener => listener(state));
  });

const patchStore = (patch: Partial<typeof initialState>) =>
  act(() => {
    useMedicineStore.setState(patch);
  });

function mountWithPersistent(enabled: boolean) {
  const medicines = [createMedicine({ id: 'm1' })];
  const reminderTimes = [createReminderTime({ id: 'r1', medicineId: 'm1' })];
  const medicineLogs = [createMedicineLog({ medicineId: 'm1', reminderTimeId: 'r1' })];
  useMedicineStore.setState({
    medicines,
    reminderTimes,
    medicineLogs,
    settings: { ...initialState.settings, persistentNotificationEnabled: enabled },
  });
  const view = renderHook(() => useForegroundSync());
  jest.clearAllMocks();
  return { view, medicines, reminderTimes, medicineLogs };
}

describe('useForegroundSync', () => {
  beforeEach(() => {
    mockListeners.clear();
    jest.clearAllMocks();
    useMedicineStore.setState({ markMissedReminders: mockMarkMissed });
  });
  afterEach(() => {
    useMedicineStore.setState(initialState, true);
  });

  it('ilaç, saat ya da kayıt değişince widget yenilenir', () => {
    renderHook(() => useForegroundSync());
    expect(mockRefreshWidget).toHaveBeenCalledTimes(1);

    patchStore({ medicines: [createMedicine({ id: 'm1' })] });
    expect(mockRefreshWidget).toHaveBeenCalledTimes(2);

    patchStore({ reminderTimes: [createReminderTime({ id: 'r1', medicineId: 'm1' })] });
    expect(mockRefreshWidget).toHaveBeenCalledTimes(3);

    patchStore({ medicineLogs: [createMedicineLog({ medicineId: 'm1', reminderTimeId: 'r1' })] });
    expect(mockRefreshWidget).toHaveBeenCalledTimes(4);
  });

  it('ekran kapanınca uygulama durumu dinleyicisi bırakılır', () => {
    const { unmount } = renderHook(() => useForegroundSync());
    expect(mockListeners.size).toBe(1);

    unmount();

    expect(mockListeners.size).toBe(0);
  });

  it('öne gelince kaçan dozlar hesaplanır, widget yenilenir ve kalıcı bildirim kaldırılır', () => {
    mountWithPersistent(false);

    emit('active');

    expect(mockMarkMissed).toHaveBeenCalledTimes(1);
    expect(mockRefreshWidget).toHaveBeenCalledTimes(1);
    expect(mockDismissPersistent).toHaveBeenCalledTimes(1);
  });

  it('arkaya geçince ayar açıksa kalıcı bildirim güncel verilerle kurulur', () => {
    const { medicines, reminderTimes, medicineLogs } = mountWithPersistent(true);

    emit('background');

    expect(mockShowPersistent).toHaveBeenCalledWith(medicines, reminderTimes, medicineLogs);
    expect(mockMarkMissed).not.toHaveBeenCalled();
  });

  it('arkaya geçince ayar kapalıysa kalıcı bildirim kurulmaz', () => {
    mountWithPersistent(false);

    emit('background');

    expect(mockShowPersistent).not.toHaveBeenCalled();
  });

  it('ayar sonradan açılırsa ilk arka plana geçişte kalıcı bildirim kurulur', () => {
    mountWithPersistent(false);

    patchStore({ settings: { ...initialState.settings, persistentNotificationEnabled: true } });
    mockShowPersistent.mockClear();
    emit('background');

    expect(mockShowPersistent).toHaveBeenCalledTimes(1);
  });

  it('yalnız "inactive" durumunda hiçbir şey yapılmaz', () => {
    mountWithPersistent(true);

    emit('inactive');

    expect(mockMarkMissed).not.toHaveBeenCalled();
    expect(mockShowPersistent).not.toHaveBeenCalled();
    expect(mockRefreshWidget).not.toHaveBeenCalled();
  });
});
