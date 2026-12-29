/**
 * "5 dakika sonra" gibi yazılar ekran açık kaldığında da doğru kalmalı: saat dakika başında ve
 * uygulama öne gelince yenilenir, ekran sökülünce arkada zamanlayıcı kalmaz.
 */
import { act, renderHook } from '@testing-library/react-native';
import { useNow } from '../../hooks/useNow';

let mockChangeAppState: (state: string) => void = () => undefined;
const mockRemove = jest.fn();
jest.mock('react-native', () => ({
  AppState: {
    addEventListener: (_type: string, handler: (state: string) => void) => {
      mockChangeAppState = handler;
      return { remove: mockRemove };
    },
  },
}));

describe('useNow', () => {
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date(2026, 8, 9, 8, 0, 20));
    mockRemove.mockClear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('ilk çizimde şu anı verir ve dakika dolmadan değişmez', () => {
    const { result } = renderHook(() => useNow());
    const first = result.current;
    expect(first.getTime()).toBe(new Date(2026, 8, 9, 8, 0, 20).getTime());

    act(() => {
      jest.advanceTimersByTime(39_000);
    });
    expect(result.current).toBe(first);
  });

  it('dakika başında yenilenir ve sonraki dakikayı da yakalar', () => {
    const { result } = renderHook(() => useNow());

    act(() => {
      jest.advanceTimersByTime(40_000);
    });
    expect(result.current.getTime()).toBe(new Date(2026, 8, 9, 8, 1, 0).getTime());

    act(() => {
      jest.advanceTimersByTime(60_000);
    });
    expect(result.current.getTime()).toBe(new Date(2026, 8, 9, 8, 2, 0).getTime());
  });

  it('uygulama öne gelince hemen yenilenir, arka plana gidince yenilenmez', () => {
    const { result } = renderHook(() => useNow());
    const first = result.current;

    jest.setSystemTime(new Date(2026, 8, 9, 9, 30, 0));
    act(() => mockChangeAppState('background'));
    expect(result.current).toBe(first);

    act(() => mockChangeAppState('active'));
    expect(result.current.getTime()).toBe(new Date(2026, 8, 9, 9, 30, 0).getTime());
  });

  it('sökülünce zamanlayıcı ve uygulama dinleyicisi kalmaz', () => {
    const { unmount } = renderHook(() => useNow());
    expect(jest.getTimerCount()).toBe(1);

    unmount();

    expect(jest.getTimerCount()).toBe(0);
    expect(mockRemove).toHaveBeenCalledTimes(1);
  });

  it('öne gelince kurulan zamanlayıcı eskisinin yerine geçer, ikilenmez', () => {
    renderHook(() => useNow());
    act(() => mockChangeAppState('active'));
    act(() => mockChangeAppState('active'));
    expect(jest.getTimerCount()).toBe(1);
  });
});
