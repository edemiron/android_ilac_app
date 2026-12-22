/**
 * SettingsScreen helpers testleri.
 */

import {
  DEV_MODE_TAP_COUNT,
  DEV_MODE_TAP_TIMEOUT,
  isDevModeTapExpired,
} from '../../screens/SettingsScreen/helpers';

describe('Sprint 11.4: DEV_MODE constants', () => {
  it('has expected tap count', () => {
    expect(DEV_MODE_TAP_COUNT).toBe(5);
  });

  it('has expected tap timeout', () => {
    expect(DEV_MODE_TAP_TIMEOUT).toBe(3000);
  });
});

describe('isDevModeTapExpired', () => {
  it('returns true when timeout exceeded', () => {
    const now = Date.now();
    expect(isDevModeTapExpired(now - 5000, now)).toBe(true);
  });

  it('returns false when within timeout', () => {
    const now = Date.now();
    expect(isDevModeTapExpired(now - 1000, now)).toBe(false);
  });

  it('returns false exactly at boundary', () => {
    const now = Date.now();
    expect(isDevModeTapExpired(now - DEV_MODE_TAP_TIMEOUT, now)).toBe(false);
  });
});
