/**
 * SecurityScreen helpers testleri.
 */

jest.mock('react-native-haptic-feedback', () => ({
  __esModule: true,
  default: { trigger: jest.fn() },
}));

import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import {
  triggerHaptic,
  checkBiometricRequirement,
  type HapticType,
} from '../../screens/SecurityScreen/helpers';

describe('triggerHaptic', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('calls haptic with notificationSuccess type for "success"', () => {
    triggerHaptic('success');
    expect(ReactNativeHapticFeedback.trigger).toHaveBeenCalledWith(
      'notificationSuccess',
      expect.objectContaining({ enableVibrateFallback: true })
    );
  });

  it('calls haptic with notificationError type for "error"', () => {
    triggerHaptic('error');
    expect(ReactNativeHapticFeedback.trigger).toHaveBeenCalledWith(
      'notificationError',
      expect.any(Object)
    );
  });

  it('calls haptic with impactLight for "light"', () => {
    triggerHaptic('light');
    expect(ReactNativeHapticFeedback.trigger).toHaveBeenCalledWith(
      'impactLight',
      expect.any(Object)
    );
  });

  it('uses each HapticType once in coverage', () => {
    const types: HapticType[] = ['light', 'success', 'error'];
    for (const t of types) {
      triggerHaptic(t);
    }
    expect(ReactNativeHapticFeedback.trigger).toHaveBeenCalledTimes(3);
  });
});

describe('checkBiometricRequirement', () => {
  it('blocks biometric without PIN (TR)', () => {
    const result = checkBiometricRequirement(true, false, 'tr');
    expect(result.ok).toBe(false);
    expect(result.message).toMatch(/PIN/);
  });

  it('blocks biometric without PIN (EN)', () => {
    const result = checkBiometricRequirement(true, false, 'en');
    expect(result.ok).toBe(false);
  });

  it('allows biometric with PIN', () => {
    const result = checkBiometricRequirement(true, true, 'en');
    expect(result.ok).toBe(true);
  });

  it('allows disabling biometric', () => {
    expect(checkBiometricRequirement(false, false, 'en').ok).toBe(true);
  });
});
