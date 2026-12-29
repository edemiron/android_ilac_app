/**
 * Speech Utility Tests
 * Tests for TTS (Text-to-Speech) functionality using react-native-tts
 */

// Mock react-native-tts.
// NOT: Babel `jest.mock` factory'sini dosyanin basina hoist eder. Bu yuzden
// factory icindeki degiskenler (jest.fn) henuz tanimli olmayabilir. Cozum:
// factory icinde literal olarak tanimlamak veya `jest.fn()`'i inline olusturmak.
// Babel esModuleInterop: import Tts from 'react-native-tts' once
// require() yapar, sonra `.default` ile erisir. Mock'ta hem default
// hem named export saglamaliyiz.
jest.mock('react-native-tts', () => {
  const mock = {
    speak: jest.fn().mockResolvedValue(undefined),
    stop: jest.fn().mockResolvedValue(undefined),
    setDefaultLanguage: jest.fn().mockResolvedValue(undefined),
    setDefaultRate: jest.fn().mockResolvedValue(undefined),
    setDefaultPitch: jest.fn().mockResolvedValue(undefined),
    voices: jest.fn().mockResolvedValue([]),
    addEventListener: jest.fn(),
    removeAllListeners: jest.fn(),
  };
  return {
    __esModule: true,
    default: mock,
    ...mock,
  };
});

// Test disinda mock fonksiyon referanslari gerekirse:
// `import { speak } from 'react-native-tts'` ile alabiliriz.
const mockSpeak = jest.requireMock('react-native-tts').speak as jest.Mock;
const mockStop = jest.requireMock('react-native-tts').stop as jest.Mock;
const mockSetDefaultLanguage = jest.requireMock('react-native-tts').setDefaultLanguage as jest.Mock;
const mockAddEventListener = jest.requireMock('react-native-tts').addEventListener as jest.Mock;

// Import after mocks
import { speak, stopSpeaking } from '../../utils/speech';

describe('Speech Utility', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Simulate immediate tts-finish event
    mockAddEventListener.mockImplementation((event: string, callback: () => void) => {
      if (event === 'tts-finish') {
        setTimeout(callback, 0);
      }
    });
  });

  describe('speak', () => {
    it('should speak custom message in Turkish', async () => {
      const promise = speak('Merhaba Dünya', 'tr');
      await promise;

      expect(mockSetDefaultLanguage).toHaveBeenCalledWith('tr-TR');
      const message = mockSpeak.mock.calls[0][0];
      expect(message).toBe('Merhaba Dünya');
    });

    it('should speak custom message in English', async () => {
      const promise = speak('Hello World', 'en');
      await promise;

      expect(mockSetDefaultLanguage).toHaveBeenCalledWith('en-US');
      const message = mockSpeak.mock.calls[0][0];
      expect(message).toBe('Hello World');
    });

    it('should stop current speech before starting', async () => {
      const promise = speak('Test message', 'tr');
      await promise;

      expect(mockStop).toHaveBeenCalled();
    });

    it('should default to Turkish language', async () => {
      const promise = speak('Test');
      await promise;

      expect(mockSetDefaultLanguage).toHaveBeenCalledWith('tr-TR');
    });
  });

  describe('stopSpeaking', () => {
    it('should call stop', async () => {
      await stopSpeaking();

      expect(mockStop).toHaveBeenCalled();
    });

    it('should handle stop errors gracefully', async () => {
      mockStop.mockRejectedValueOnce(new Error('Stop failed'));

      // Should not throw
      await expect(stopSpeaking()).resolves.toBeUndefined();
    });
  });
});
