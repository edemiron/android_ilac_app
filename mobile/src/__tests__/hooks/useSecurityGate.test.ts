/**
 * useSecurityGate tests — Sprint 7 & Ox Alpha Flux v4.0 Hardening
 */

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

jest.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ isAuthenticated: true, user: null, isLoading: false }),
}));

jest.mock('../../contexts/LanguageContext', () => ({
  useLanguage: () => ({ language: 'tr', t: (k: string) => k }),
}));

jest.mock('../../utils/security', () => ({
  getSecuritySettings: jest.fn().mockResolvedValue(null),
  authenticateWithBiometrics: jest.fn().mockResolvedValue({ success: false }),
  verifyPin: jest.fn().mockResolvedValue({ success: false, error: 'Yanlış PIN' }),
  updateLastActiveTime: jest.fn().mockResolvedValue(undefined),
  getLastActiveTime: jest.fn().mockResolvedValue(null),
  shouldLockApp: jest.fn().mockResolvedValue(true),
}));

jest.mock('../../contexts/AlertContext', () => ({
  useAlert: () => ({
    showError: jest.fn(),
    showAlert: jest.fn(),
    showInfo: jest.fn(),
    showSuccess: jest.fn(),
  }),
}));

let appStateCallback: ((state: string) => void) | null = null;
jest.mock('react-native', () => ({
  Alert: { alert: jest.fn() },
  AppState: {
    addEventListener: jest.fn((event: string, cb: (state: string) => void) => {
      appStateCallback = cb;
      return {
        remove: jest.fn(() => {
          appStateCallback = null;
        }),
      };
    }),
  },
}));

import { renderHook, act } from '@testing-library/react-native';
import { useSecurityGate } from '../../hooks/useSecurityGate';
import {
  getSecuritySettings,
  updateLastActiveTime,
  shouldLockApp,
  verifyPin,
} from '../../utils/security';

describe('useSecurityGate', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    appStateCallback = null;
    (getSecuritySettings as jest.Mock).mockResolvedValue(null);
    (shouldLockApp as jest.Mock).mockResolvedValue(true);
  });

  it('sets securityCheckComplete=true when no security enabled', async () => {
    const { result } = renderHook(() => useSecurityGate());
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 10));
    });

    expect(result.current.securityCheckComplete).toBe(true);
  });

  it('starts with empty PIN and not showing entry', () => {
    const { result } = renderHook(() => useSecurityGate());
    expect(result.current.pinInput).toBe('');
    expect(result.current.showPinEntry).toBe(false);
  });

  it('updates pinInput via setter', () => {
    const { result } = renderHook(() => useSecurityGate());
    act(() => {
      result.current.setPinInput('1234');
    });
    expect(result.current.pinInput).toBe('1234');
  });

  it('handlePinCancel clears pin and hides entry', () => {
    const { result } = renderHook(() => useSecurityGate());
    act(() => {
      result.current.setPinInput('1234');
    });

    act(() => {
      result.current.handlePinCancel();
    });

    expect(result.current.pinInput).toBe('');
    expect(result.current.showPinEntry).toBe(false);
  });

  it('prompts for PIN when security is enabled with PIN type', async () => {
    (getSecuritySettings as jest.Mock).mockResolvedValue({
      securityEnabled: true,
      securityType: 'pin',
      lockTimeout: 0,
    });

    const { result } = renderHook(() => useSecurityGate());
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 10));
    });

    expect(result.current.securityCheckComplete).toBe(false);
    expect(result.current.showPinEntry).toBe(true);
  });

  it('re-locks when AppState changes to active and timeout is reached', async () => {
    (getSecuritySettings as jest.Mock).mockResolvedValue({
      securityEnabled: true,
      securityType: 'pin',
      lockTimeout: 1,
    });
    (shouldLockApp as jest.Mock).mockResolvedValue(true);

    const { result } = renderHook(() => useSecurityGate());
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 10));
    });

    expect(result.current.showPinEntry).toBe(true);

    // Simulate backgrounding
    await act(async () => {
      appStateCallback?.('background');
    });
    expect(updateLastActiveTime).toHaveBeenCalled();

    // Simulate foregrounding with lock required
    await act(async () => {
      appStateCallback?.('active');
    });
    expect(shouldLockApp).toHaveBeenCalled();
    expect(result.current.showPinEntry).toBe(true);
  });

  it('successfully unlocks on valid PIN verification', async () => {
    (getSecuritySettings as jest.Mock).mockResolvedValue({
      securityEnabled: true,
      securityType: 'pin',
      lockTimeout: 0,
    });
    (verifyPin as jest.Mock).mockResolvedValue({ success: true });

    const onPinSuccess = jest.fn();
    const { result } = renderHook(() => useSecurityGate({ onPinSuccess }));
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 10));
    });

    act(() => {
      result.current.setPinInput('1234');
    });

    await act(async () => {
      await result.current.handlePinVerify();
    });

    expect(result.current.securityCheckComplete).toBe(true);
    expect(result.current.showPinEntry).toBe(false);
    expect(onPinSuccess).toHaveBeenCalled();
  });
});
