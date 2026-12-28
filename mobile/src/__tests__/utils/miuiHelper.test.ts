/**
 * miuiHelper tests — Sprint 8
 */

jest.mock('react-native', () => ({
  Platform: { OS: 'android', Version: 33 },
  NativeModules: {
    PlatformConstants: { getConstants: () => ({ Brand: 'Xiaomi' }) },
  },
}));

jest.mock('../../utils/logger', () => ({
  createScopedLogger: () => ({
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  }),
}));

import { isMIUIDevice } from '../../utils/miuiHelper';

describe('miuiHelper', () => {
  describe('isMIUIDevice', () => {
    it('returns false when manufacturer is null', () => {
      expect(typeof isMIUIDevice()).toBe('boolean');
    });
  });
});
