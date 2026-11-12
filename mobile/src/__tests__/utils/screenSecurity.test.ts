jest.mock('react-native', () => ({
  Platform: { OS: 'android' },
  NativeModules: {},
}));

import { Platform, NativeModules } from 'react-native';
import { renderHook } from '@testing-library/react-native';
import { setScreenSecurity, useScreenSecurity } from '../../utils/security/screenSecurity';

describe('Screen Security Module (KVKK FLAG_SECURE)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    Platform.OS = 'android';
    NativeModules.AlarmModule = {
      setScreenSecure: jest.fn().mockResolvedValue(true),
    };
  });

  it('enables screen security via AlarmModule.setScreenSecure(true) on Android', async () => {
    const result = await setScreenSecurity(true);
    expect(result).toBe(true);
    expect(NativeModules.AlarmModule.setScreenSecure).toHaveBeenCalledWith(true);
  });

  it('disables screen security via AlarmModule.setScreenSecure(false) on Android', async () => {
    const result = await setScreenSecurity(false);
    expect(result).toBe(true);
    expect(NativeModules.AlarmModule.setScreenSecure).toHaveBeenCalledWith(false);
  });

  it('returns true on non-Android platforms without calling native module', async () => {
    Platform.OS = 'ios';
    const result = await setScreenSecurity(true);
    expect(result).toBe(true);
    expect(NativeModules.AlarmModule.setScreenSecure).not.toHaveBeenCalled();
  });

  it('handles errors gracefully when native module rejects', async () => {
    NativeModules.AlarmModule.setScreenSecure = jest.fn().mockRejectedValue(new Error('Native error'));
    const result = await setScreenSecurity(true);
    expect(result).toBe(false);
  });

  it('handles missing native module or method safely', async () => {
    NativeModules.AlarmModule = {};
    const result = await setScreenSecurity(true);
    expect(result).toBe(false);
  });

  it('useScreenSecurity enables on mount and disables on unmount', () => {
    const { unmount } = renderHook(() => useScreenSecurity(true));

    expect(NativeModules.AlarmModule.setScreenSecure).toHaveBeenCalledWith(true);

    unmount();

    expect(NativeModules.AlarmModule.setScreenSecure).toHaveBeenCalledWith(false);
  });

  it('useScreenSecurity does nothing when enabled is false', () => {
    renderHook(() => useScreenSecurity(false));

    expect(NativeModules.AlarmModule.setScreenSecure).not.toHaveBeenCalled();
  });
});
