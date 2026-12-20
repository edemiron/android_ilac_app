import { renderHook, act, waitFor } from '@testing-library/react-native';

const mockIsReduceMotionEnabled = jest.fn();
const mockAddEventListener = jest.fn();

jest.mock('react-native', () => ({
  AccessibilityInfo: {
    isReduceMotionEnabled: (...args: unknown[]) => mockIsReduceMotionEnabled(...args),
    addEventListener: (...args: unknown[]) => mockAddEventListener(...args),
  },
}));

import { useReduceMotion } from '../../hooks/useReduceMotion';

describe('useReduceMotion', () => {
  let remove: jest.Mock;
  let listener: (v: boolean) => void;

  beforeEach(() => {
    remove = jest.fn();
    listener = () => {};
    mockIsReduceMotionEnabled.mockReset();
    mockAddEventListener.mockReset();
    mockAddEventListener.mockImplementation((_event: string, cb: (v: boolean) => void) => {
      listener = cb;
      return { remove };
    });
  });

  it('sistem tercihi aciksa true doner ve unmount ta aboneligi kaldirir', async () => {
    mockIsReduceMotionEnabled.mockResolvedValue(true);
    const { result, unmount } = renderHook(() => useReduceMotion());
    expect(result.current).toBe(false);
    await waitFor(() => expect(result.current).toBe(true));
    expect(mockAddEventListener).toHaveBeenCalledWith('reduceMotionChanged', expect.any(Function));
    unmount();
    expect(remove).toHaveBeenCalledTimes(1);
  });

  it('varsayilan false; reduceMotionChanged ile guncellenir', async () => {
    mockIsReduceMotionEnabled.mockResolvedValue(false);
    const { result } = renderHook(() => useReduceMotion());
    await act(async () => {
      await Promise.resolve();
    });
    expect(result.current).toBe(false);
    act(() => listener(true));
    expect(result.current).toBe(true);
  });

  it('okuma reddedilirse false kalir', async () => {
    mockIsReduceMotionEnabled.mockRejectedValue(new Error('x'));
    const { result } = renderHook(() => useReduceMotion());
    await act(async () => {
      await Promise.resolve();
    });
    expect(result.current).toBe(false);
  });

  it('AccessibilityInfo atarsa bile hook cokmez (alarm ekrani korumasi)', () => {
    mockIsReduceMotionEnabled.mockImplementation(() => {
      throw new Error('native modul yok');
    });
    const { result, unmount } = renderHook(() => useReduceMotion());
    expect(result.current).toBe(false);
    expect(() => unmount()).not.toThrow();
  });
});
