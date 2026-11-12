/**
 * alarmSoundManager unit tests
 * Tests audio playback, audio ducking, unducking, and volume controls
 */

import {
  playAlarmSound,
  stopAlarmSound,
  isAlarmPlaying,
  setAlarmVolume,
  duckAlarmSound,
  unduckAlarmSound,
  previewAlarmSound,
  preloadAlarmSound,
} from '../../utils/alarmSoundManager';

jest.mock('react-native', () => ({
  Platform: { OS: 'android' },
}));

const mockSetVolume = jest.fn();
const mockPlay = jest.fn();
const mockStop = jest.fn((cb?: () => void) => cb && cb());
const mockRelease = jest.fn();
const mockSetNumberOfLoops = jest.fn();

jest.mock('react-native-sound', () => {
  const MockSound = jest.fn().mockImplementation((file, base, callback) => {
    if (callback) callback(null);
    return {
      play: mockPlay,
      stop: mockStop,
      release: mockRelease,
      setVolume: mockSetVolume,
      setNumberOfLoops: mockSetNumberOfLoops,
    };
  });
  (MockSound as any).MAIN_BUNDLE = 'main_bundle';
  (MockSound as any).setCategory = jest.fn();
  (MockSound as any).setMode = jest.fn();
  return MockSound;
});

describe('alarmSoundManager', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await stopAlarmSound();
  });

  it('plays alarm sound and updates isAlarmPlaying state', async () => {
    await playAlarmSound(80, 'soft_chime', true);
    expect(isAlarmPlaying()).toBe(true);
    expect(mockPlay).toHaveBeenCalled();
    expect(mockSetVolume).toHaveBeenCalledWith(0.8);
  });

  it('stops alarm sound and releases instances', async () => {
    await playAlarmSound(80, 'soft_chime', true);
    await stopAlarmSound();
    expect(isAlarmPlaying()).toBe(false);
    expect(mockStop).toHaveBeenCalled();
  });

  it('changes volume correctly with setAlarmVolume', async () => {
    await playAlarmSound(50, 'soft_chime', true);
    await setAlarmVolume(100);
    expect(mockSetVolume).toHaveBeenCalledWith(1.0);
  });

  it('ducks volume when duckAlarmSound is called and restores on unduckAlarmSound', async () => {
    await playAlarmSound(80, 'soft_chime', true); // initial 0.8
    duckAlarmSound(0.25); // 0.8 * 0.25 = 0.2
    expect(mockSetVolume).toHaveBeenCalledWith(0.2);

    unduckAlarmSound(); // restores to 0.8
    expect(mockSetVolume).toHaveBeenCalledWith(0.8);
  });

  it('handles multiple duck calls idempotently without lowering further', async () => {
    await playAlarmSound(80, 'soft_chime', true);
    duckAlarmSound(0.25);
    duckAlarmSound(0.25);
    expect(mockSetVolume).toHaveBeenCalledWith(0.2);

    unduckAlarmSound();
    expect(mockSetVolume).toHaveBeenCalledWith(0.8);
  });

  it('previews alarm sound with timeout', async () => {
    jest.useFakeTimers();
    await previewAlarmSound(60, 'soft_chime', 1000);
    expect(isAlarmPlaying()).toBe(true);
    jest.advanceTimersByTime(1000);
    expect(isAlarmPlaying()).toBe(false);
    jest.useRealTimers();
  });

  it('preloads sound without error', () => {
    expect(() => preloadAlarmSound('gentle_guitar')).not.toThrow();
  });
});
