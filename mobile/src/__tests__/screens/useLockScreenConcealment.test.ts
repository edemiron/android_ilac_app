/**
 * Alarm ekrani kilit ekraninin ustunde acilir; gizlilik ayari acikken ad
 * kilit acilana kadar gosterilmez.
 * Gerekce: src/screens/AlarmScreen/hooks/useLockScreenConcealment.ts.
 */

import { act, renderHook } from '@testing-library/react-native';

// Jest ortaminda native AppState modulu yok.
jest.mock('react-native/Libraries/AppState/AppState', () => ({
  __esModule: true,
  default: { addEventListener: jest.fn(() => ({ remove: jest.fn() })), currentState: 'active' },
}));

let mockHideName = false;
jest.mock('../../stores/medicineStore', () => ({
  useMedicineStore: (selector: (state: unknown) => unknown) =>
    selector({ settings: { hideMedicineNameInReminders: mockHideName } }),
}));

const mockIsDeviceLocked = jest.fn();
jest.mock('../../utils/notifications/nativeAlarm', () => ({
  isDeviceLocked: () => mockIsDeviceLocked(),
}));

import { useLockScreenConcealment } from '../../screens/AlarmScreen/hooks/useLockScreenConcealment';

const flush = async () => {
  await act(async () => {
    await Promise.resolve();
  });
};

beforeEach(() => {
  jest.useFakeTimers();
  mockIsDeviceLocked.mockReset();
  mockHideName = false;
});

afterEach(() => {
  jest.useRealTimers();
});

describe('useLockScreenConcealment', () => {
  it('ayar kapaliyken gizlemez ve kilit durumunu hic sormaz', async () => {
    const { result } = renderHook(() => useLockScreenConcealment());
    await flush();

    expect(result.current).toBe(false);
    expect(mockIsDeviceLocked).not.toHaveBeenCalled();
  });

  it('ayar acikken ilk karede gizlidir; kilit acilinca adi gosterir ve sormayi birakir', async () => {
    mockHideName = true;
    mockIsDeviceLocked.mockResolvedValue(true);

    const { result } = renderHook(() => useLockScreenConcealment());
    expect(result.current).toBe(true); // native cevap gelmeden once bile
    await flush();
    expect(result.current).toBe(true);

    mockIsDeviceLocked.mockResolvedValue(false);
    await act(async () => {
      jest.advanceTimersByTime(1500);
      await Promise.resolve();
    });
    expect(result.current).toBe(false);

    const callsAfterUnlock = mockIsDeviceLocked.mock.calls.length;
    await act(async () => {
      jest.advanceTimersByTime(6000);
      await Promise.resolve();
    });
    expect(mockIsDeviceLocked.mock.calls.length).toBe(callsAfterUnlock);
  });

  it('ayar acik ama telefon zaten acik: ad gosterilir', async () => {
    mockHideName = true;
    mockIsDeviceLocked.mockResolvedValue(false);

    const { result } = renderHook(() => useLockScreenConcealment());
    await flush();

    expect(result.current).toBe(false);
  });
});
