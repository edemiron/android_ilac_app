/**
 * notifications/wake tests — Sprint 3 devamı
 */

jest.mock('react-native', () => ({
  Platform: { OS: 'android' },
  NativeModules: {},
}));

jest.mock('../../utils/logger', () => ({
  createScopedLogger: () => ({
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  }),
}));

import { NativeModules } from 'react-native';
import { setSosModalVisible, wakeAndOpenApp } from '../../utils/notifications/wake';

describe('notifications/wake', () => {
  beforeEach(() => {
    NativeModules.AlarmModule = undefined;
  });

  describe('wakeAndOpenApp', () => {
    it('returns false when AlarmModule unavailable', async () => {
      const result = await wakeAndOpenApp();
      expect(result).toBe(false);
    });

    it('returns true on successful AlarmModule call', async () => {
      const wakeAndOpenAppMock = jest.fn().mockResolvedValue(undefined);
      NativeModules.AlarmModule = { wakeAndOpenApp: wakeAndOpenAppMock };
      const result = await wakeAndOpenApp();
      expect(result).toBe(true);
      // Kotlin tarafı bir parametre bekler; eksik verilirse köprü çağrıyı reddeder.
      expect(wakeAndOpenAppMock).toHaveBeenCalledWith(null);
    });

    it('returns false when AlarmModule throws', async () => {
      NativeModules.AlarmModule = {
        wakeAndOpenApp: jest.fn().mockRejectedValue(new Error('Native failed')),
      };
      const result = await wakeAndOpenApp();
      expect(result).toBe(false);
    });
  });

  describe('setSosModalVisible', () => {
    it('durumu native tarafa iletir', async () => {
      const native = jest.fn().mockResolvedValue(true);
      NativeModules.AlarmModule = { setSosModalVisible: native };
      await setSosModalVisible(false);
      expect(native).toHaveBeenCalledWith(false);
    });

    it('native hata verse de SOS ekranını düşürmez', async () => {
      NativeModules.AlarmModule = {
        setSosModalVisible: jest.fn().mockRejectedValue(new Error('Native failed')),
      };
      await expect(setSosModalVisible(true)).resolves.toBeUndefined();
    });
  });
});
