import {
  calibrateSpeechRate,
  speakAdvancedMedicineReminder,
  stopAdvancedSpeaking,
  speakAlarmNotification,
  speakTestMessage,
  getAvailableVoices,
} from '../../utils/advancedSpeech';

// Mock react-native-tts
jest.mock('react-native-tts', () => {
  let listeners: Record<string, ((event: any) => void)[]> = {};

  return {
    setDefaultLanguage: jest.fn().mockResolvedValue('success'),
    setDefaultRate: jest.fn().mockResolvedValue('success'),
    setDefaultPitch: jest.fn().mockResolvedValue('success'),
    setDefaultVoice: jest.fn().mockResolvedValue('success'),
    speak: jest.fn((text: string) => {
      // Simulate finish event asynchronously
      setTimeout(() => {
        if (listeners['tts-finish']) {
          listeners['tts-finish'].forEach(cb => cb({ utteranceId: '1' }));
        }
      }, 10);
      return Promise.resolve(1);
    }),
    stop: jest.fn().mockResolvedValue('success'),
    voices: jest.fn().mockResolvedValue([
      { id: 'tr-tr-x-dfa-network', name: 'Türkçe Kadın 1', language: 'tr-TR' },
      { id: 'tr-tr-x-dfb-network', name: 'Türkçe Erkek 1', language: 'tr-TR' },
      { id: 'en-us-x-sfg-network', name: 'English US', language: 'en-US' },
    ]),
    addEventListener: jest.fn((event: string, cb: (e: any) => void) => {
      if (!listeners[event]) listeners[event] = [];
      listeners[event].push(cb);
    }),
    removeAllListeners: jest.fn((event?: string) => {
      if (event) {
        delete listeners[event];
      } else {
        listeners = {};
      }
    }),
  };
});

describe('Advanced Speech Utility (Gelişmiş TTS Motoru)', () => {
  const mockTts = jest.requireMock('react-native-tts');

  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(async () => {
    await stopAdvancedSpeaking();
  });

  describe('calibrateSpeechRate', () => {
    it('should map legacy 0.5 to standard 1.0 rate', () => {
      expect(calibrateSpeechRate(0.5)).toBe(1.0);
      expect(calibrateSpeechRate(0.48)).toBe(1.0);
      expect(calibrateSpeechRate(0.52)).toBe(1.0);
    });

    it('should map legacy 0.38 to calm 0.85 rate', () => {
      expect(calibrateSpeechRate(0.38)).toBe(0.85);
      expect(calibrateSpeechRate(0.4)).toBe(0.85);
    });

    it('should map legacy 0.62 to fluent 1.15 rate', () => {
      expect(calibrateSpeechRate(0.62)).toBe(1.15);
      expect(calibrateSpeechRate(0.65)).toBe(1.15);
    });

    it('should clamp out-of-range rates safely', () => {
      expect(calibrateSpeechRate(undefined)).toBe(1.0);
      expect(calibrateSpeechRate(0)).toBe(1.0);
      expect(calibrateSpeechRate(2.5)).toBe(1.4);
      expect(calibrateSpeechRate(0.2)).toBe(0.85);
    });
  });

  describe('speakAdvancedMedicineReminder', () => {
    it('should speak normalized medicine reminder in Turkish', async () => {
      await speakAdvancedMedicineReminder('Parol', '500 mg', 'after_meal', 'tr', {
        speechRate: 1.0,
      });

      expect(mockTts.speak).toHaveBeenCalled();
      const spokenText = mockTts.speak.mock.calls[0][0];
      expect(spokenText).toContain('Parol');
      expect(spokenText).toContain('beş yüz miligram');
      expect(spokenText).toContain('tok karnına');
    });

    it('should respect voiceId if provided', async () => {
      await speakAdvancedMedicineReminder('Aspirin', '100 mg', undefined, 'tr', {
        voiceId: 'tr-tr-x-dfa-network',
      });

      expect(mockTts.setDefaultVoice).toHaveBeenCalledWith('tr-tr-x-dfa-network');
    });
  });

  describe('speakAlarmNotification', () => {
    it('should not speak when ttsEnabled is false', async () => {
      await speakAlarmNotification('TestMed', '1 tb', undefined, 'tr', { ttsEnabled: false });

      expect(mockTts.speak).not.toHaveBeenCalled();
    });

    it('should speak when ttsEnabled is true', async () => {
      await speakAlarmNotification('TestMed', '1 tb', 'before_meal', 'tr', { ttsEnabled: true });

      expect(mockTts.speak).toHaveBeenCalled();
      const spoken = mockTts.speak.mock.calls[0][0];
      expect(spoken).toContain('bir tablet');
      expect(spoken).toContain('aç karnına');
    });
  });

  describe('speakTestMessage', () => {
    it('should speak a realistic clinic sample message', async () => {
      await speakTestMessage('tr', { speechRate: 1.0 });

      expect(mockTts.speak).toHaveBeenCalled();
      const spoken = mockTts.speak.mock.calls[0][0];
      expect(spoken).toContain('Aspirin');
      expect(spoken).toContain('beş yüz miligram');
    });
  });

  describe('getAvailableVoices', () => {
    it('should return available voices list', async () => {
      const voices = await getAvailableVoices();
      expect(voices.length).toBe(3);
      expect(voices[0].name).toBe('Türkçe Kadın 1');
    });
  });

  describe('stopAdvancedSpeaking', () => {
    it('should stop TTS and cancel the pending repeat', async () => {
      jest.useFakeTimers();
      try {
        const speaking = speakAdvancedMedicineReminder('Parol', '500 mg', undefined, 'tr', {
          repeatCount: 2,
        });
        await jest.advanceTimersByTimeAsync(50);
        await speaking;
        expect(mockTts.speak).toHaveBeenCalledTimes(1);

        await stopAdvancedSpeaking();
        await jest.advanceTimersByTimeAsync(5000);

        expect(mockTts.stop).toHaveBeenCalled();
        expect(mockTts.speak).toHaveBeenCalledTimes(1);
      } finally {
        jest.useRealTimers();
      }
    });
  });
});
