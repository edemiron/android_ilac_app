/**
 * useSecurityGate tests — Sprint 7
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
  resolveEffectiveSecuritySettings: jest.fn().mockResolvedValue(null),
  authenticateWithBiometrics: jest.fn().mockResolvedValue({ success: false }),
  isPinSet: jest.fn().mockResolvedValue(true),
  verifyPin: jest.fn().mockResolvedValue({ success: false, error: 'Yanlış PIN' }),
  updateLastActiveTime: jest.fn().mockResolvedValue(undefined),
  getLastActiveTime: jest.fn().mockResolvedValue(null),
  shouldLockApp: jest.fn().mockResolvedValue(true),
}));

const mockAppStateListeners: Array<(state: string) => void> = [];
jest.mock('react-native', () => ({
  Alert: { alert: jest.fn() },
  AppState: {
    addEventListener: jest.fn((_event: string, listener: (state: string) => void) => {
      mockAppStateListeners.push(listener);
      return {
        remove: () => {
          const index = mockAppStateListeners.indexOf(listener);
          if (index >= 0) mockAppStateListeners.splice(index, 1);
        },
      };
    }),
  },
}));

import { renderHook, act } from '@testing-library/react-native';
import { useSecurityGate, AUTO_LOCK_MIN_BACKGROUND_MS } from '../../hooks/useSecurityGate';
import * as security from '../../utils/security';

const mockedSecurity = security as jest.Mocked<typeof security>;
const flush = async () => {
  await act(async () => {
    await new Promise(resolve => setTimeout(resolve, 10));
  });
};
const emitAppState = async (state: string) => {
  await act(async () => {
    mockAppStateListeners.forEach(listener => listener(state));
    await new Promise(resolve => setTimeout(resolve, 10));
  });
};
const PIN_SETTINGS = {
  securityEnabled: true,
  securityType: 'pin' as const,
  biometricsEnabled: false,
  lockTimeout: 0,
};

describe('useSecurityGate', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAppStateListeners.length = 0;
    mockedSecurity.resolveEffectiveSecuritySettings.mockResolvedValue(null);
    mockedSecurity.shouldLockApp.mockResolvedValue(true);
    mockedSecurity.authenticateWithBiometrics.mockResolvedValue({ success: false });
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

  describe('PIN kapisi', () => {
    it('PIN modunda acilista PIN ister ve kapiyi KAPALI tutar', async () => {
      mockedSecurity.resolveEffectiveSecuritySettings.mockResolvedValue(PIN_SETTINGS);

      const { result } = renderHook(() => useSecurityGate());
      await flush();

      expect(result.current.showPinEntry).toBe(true);
      expect(result.current.securityCheckComplete).toBe(false);
    });

    it('dogru PIN kapiyi acar', async () => {
      mockedSecurity.resolveEffectiveSecuritySettings.mockResolvedValue(PIN_SETTINGS);
      mockedSecurity.verifyPin.mockResolvedValueOnce({ success: true });

      const { result } = renderHook(() => useSecurityGate());
      await flush();
      act(() => result.current.setPinInput('2580'));
      await act(async () => {
        await result.current.handlePinVerify();
      });

      expect(result.current.securityCheckComplete).toBe(true);
      expect(result.current.showPinEntry).toBe(false);
    });
  });

  describe('otomatik kilit', () => {
    const unlock = async () => {
      mockedSecurity.resolveEffectiveSecuritySettings.mockResolvedValue(PIN_SETTINGS);
      mockedSecurity.verifyPin.mockResolvedValueOnce({ success: true });
      const hook = renderHook(() => useSecurityGate());
      await flush();
      act(() => hook.result.current.setPinInput('2580'));
      await act(async () => {
        await hook.result.current.handlePinVerify();
      });
      expect(hook.result.current.securityCheckComplete).toBe(true);
      return hook;
    };

    let nowSpy: jest.SpyInstance;
    let fakeNow: number;
    beforeEach(() => {
      fakeNow = 1_800_000_000_000;
      nowSpy = jest.spyOn(Date, 'now').mockImplementation(() => fakeNow);
    });
    afterEach(() => {
      nowSpy.mockRestore();
    });

    it('arka plandan donuste sure dolduysa yeniden kilitler', async () => {
      const { result } = await unlock();

      await emitAppState('background');
      fakeNow += AUTO_LOCK_MIN_BACKGROUND_MS + 1;
      await emitAppState('active');

      expect(result.current.securityCheckComplete).toBe(false);
      expect(result.current.showPinEntry).toBe(true);
    });

    it('arka plana giderken son aktif zamani damgalar', async () => {
      await unlock();
      mockedSecurity.updateLastActiveTime.mockClear();

      await emitAppState('background');

      expect(mockedSecurity.updateLastActiveTime).toHaveBeenCalledTimes(1);
    });

    it('cok kisa arka plan gecisi (sistem diyalogu) kilitlemez', async () => {
      const { result } = await unlock();

      await emitAppState('background');
      fakeNow += 500;
      await emitAppState('active');

      expect(result.current.securityCheckComplete).toBe(true);
    });

    it('kilit suresi dolmadiysa kilitlemez', async () => {
      const { result } = await unlock();
      mockedSecurity.shouldLockApp.mockResolvedValue(false);

      await emitAppState('background');
      fakeNow += 60_000;
      await emitAppState('active');

      expect(result.current.securityCheckComplete).toBe(true);
    });

    it('guvenlik kapaliyken hic kilitlemez', async () => {
      const { result } = renderHook(() => useSecurityGate());
      await flush();

      await emitAppState('background');
      fakeNow += 60_000;
      await emitAppState('active');

      expect(result.current.securityCheckComplete).toBe(true);
      expect(result.current.showPinEntry).toBe(false);
    });

    it('biyometrik istem sirasindaki gecisler kilit dongusu uretmez', async () => {
      mockedSecurity.resolveEffectiveSecuritySettings.mockResolvedValue({
        ...PIN_SETTINGS,
        securityType: 'both',
        biometricsEnabled: true,
      });
      // Biyometrik istem acikken Android background -> active uretir.
      mockedSecurity.authenticateWithBiometrics.mockImplementation(async () => {
        mockAppStateListeners.forEach(listener => listener('background'));
        fakeNow += 10_000;
        mockAppStateListeners.forEach(listener => listener('active'));
        return { success: true };
      });

      const { result } = renderHook(() => useSecurityGate());
      await flush();

      expect(result.current.securityCheckComplete).toBe(true);
      expect(mockedSecurity.authenticateWithBiometrics).toHaveBeenCalledTimes(1);
    });
  });

  describe('parmak izi penceresi kapatılınca', () => {
    const open = async (securityType: 'biometric' | 'both', hasPin: boolean) => {
      mockedSecurity.resolveEffectiveSecuritySettings.mockResolvedValue({
        ...PIN_SETTINGS,
        securityType,
        biometricsEnabled: true,
      });
      mockedSecurity.isPinSet.mockResolvedValue(hasPin);
      const { result } = renderHook(() => useSecurityGate());
      await flush();
      return result;
    };

    it('PIN yoksa PIN girişi değil yeniden deneme sunar', async () => {
      const result = await open('biometric', false);

      expect(result.current.showPinEntry).toBe(false);
      expect(result.current.showBiometricRetry).toBe(true);
      expect(result.current.securityCheckComplete).toBe(false);
    });

    it.each(['biometric', 'both'] as const)('PIN varsa (%s) PIN ister', async securityType => {
      const result = await open(securityType, true);

      expect(result.current.showPinEntry).toBe(true);
      expect(result.current.showBiometricRetry).toBe(false);
      expect(result.current.securityCheckComplete).toBe(false);
    });

    it('art arda iki dokunuş tek pencere açar', async () => {
      const result = await open('biometric', false);
      mockedSecurity.authenticateWithBiometrics.mockReturnValue(new Promise(() => undefined));

      act(() => {
        result.current.retryBiometrics();
        result.current.retryBiometrics();
      });
      await flush();

      expect(mockedSecurity.authenticateWithBiometrics).toHaveBeenCalledTimes(2);
      expect(result.current.showBiometricRetry).toBe(false);
    });
  });
});
