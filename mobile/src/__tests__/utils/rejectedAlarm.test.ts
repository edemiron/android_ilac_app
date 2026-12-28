/** Geri çevrilen alarmı kapatan köprü: Notifee bildirimi + yalnız o doza ait native kaynaklar. */
import { dismissNotification } from '../../utils/notifications/actions';
import { endRejectedAlarm } from '../../utils/notifications/rejectedAlarm';

const mockAlarmModule = { endRejectedAlarm: jest.fn(), stopNativeAlarm: jest.fn() };
jest.mock('react-native', () => ({
  NativeModules: { AlarmModule: mockAlarmModule },
  Platform: { OS: 'android', select: (o: { android?: unknown }) => o.android },
}));
jest.mock('../../utils/notifications/actions', () => ({
  dismissNotification: jest.fn().mockResolvedValue(undefined),
}));

const data = { medicineId: 'med-1', reminderTimeId: 'rt-1', scheduledTime: '2024-06-25T08:00:00Z' };

describe('endRejectedAlarm', () => {
  const { endRejectedAlarm: endNative, stopNativeAlarm } = mockAlarmModule;

  beforeEach(() => {
    jest.clearAllMocks();
    endNative.mockResolvedValue(true);
  });

  it('bildirimi ve dozun sesini kapatır; hangi dozun çaldığına bakmayan durdurucuyu çağırmaz', async () => {
    await endRejectedAlarm(data, { stopRinging: true });
    expect(dismissNotification).toHaveBeenCalledWith('alarm-med-1-rt-1');
    expect(endNative).toHaveBeenCalledWith('med-1', 'rt-1', true);
    expect(stopNativeAlarm).not.toHaveBeenCalled();
  });

  it('ses sürecekse bildirim kalır, yalnız pencere bırakılır', async () => {
    await endRejectedAlarm(data, { stopRinging: false });
    expect(dismissNotification).not.toHaveBeenCalled();
    expect(endNative).toHaveBeenCalledWith('med-1', 'rt-1', false);
  });

  it('native hata alarm akışını düşürmez', async () => {
    endNative.mockRejectedValue(new Error('köprü yok'));
    await expect(endRejectedAlarm(data, { stopRinging: true })).resolves.toBeUndefined();
  });
});
