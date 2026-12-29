import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';

jest.mock('react-native', () => require('../../helpers/kutuTestKit').reactNativeMock());
jest.mock('../../../contexts/ThemeContext', () => {
  const actual = jest.requireActual('../../../contexts/ThemeContext');
  return { ...actual, useTheme: () => ({ colors: actual.lightColors, isDark: false }) };
});
jest.mock('../../../hooks/useOemShieldStatus', () => ({ useOemShieldStatus: jest.fn() }));
jest.mock('../../../utils/oemShieldEngine', () => ({ openOEMShieldSetting: jest.fn() }));

import { AlarmHealthBanner } from '../../../screens/HomeScreen/components/AlarmHealthBanner';
import { useOemShieldStatus } from '../../../hooks/useOemShieldStatus';
import { openOEMShieldSetting } from '../../../utils/oemShieldEngine';

const mockedStatus = useOemShieldStatus as jest.Mock;
const notifySettingsOpened = jest.fn();

const GRANTED = {
  notifications: true,
  exactAlarm: true,
  fullScreenIntent: true,
  batteryOptimizationIgnored: true,
};

/** İzinleri verilenler üzerine yazılır; `false` olan eksik izindir. */
function givenPermissions(overrides: Partial<typeof GRANTED> = {}, isResolved = true) {
  mockedStatus.mockReturnValue({
    isResolved,
    status: isResolved ? { ...GRANTED, ...overrides } : null,
    notifySettingsOpened,
  });
}

describe('AlarmHealthBanner', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('durum henüz çözülmediyse ya da bütün izinler verilmişse görünmez', () => {
    givenPermissions({}, false);
    expect(render(<AlarmHealthBanner />).queryByTestId('alarm-health-banner')).toBeNull();

    givenPermissions();
    expect(render(<AlarmHealthBanner />).queryByTestId('alarm-health-banner')).toBeNull();
  });

  it.each([
    [
      'bildirim izni her şeyden önce gelir',
      { notifications: false, exactAlarm: false, fullScreenIntent: false },
      'Bildirim izni kapalı',
      'Bildirimleri aç',
    ],
    [
      'sonra tam zamanında alarm izni',
      { exactAlarm: false, fullScreenIntent: false, batteryOptimizationIgnored: false },
      'Tam zamanında alarm izni kapalı',
      'İzni aç',
    ],
    [
      'sonra tam ekran izni',
      { fullScreenIntent: false, batteryOptimizationIgnored: false },
      'Tam ekran izni kapalı',
      'İzni aç',
    ],
    [
      'en sonda pil kısıtlaması',
      { batteryOptimizationIgnored: false },
      'Pil kısıtlaması açık',
      'Kısıtlamayı kaldır',
    ],
  ])('eksik izinlerden yalnız biri gösterilir: %s', (_rule, missing, title, action) => {
    givenPermissions(missing);
    const { getByText, getAllByTestId, getByLabelText } = render(<AlarmHealthBanner />);

    expect(getAllByTestId('alarm-health-banner')).toHaveLength(1);
    expect(getByText(title)).toBeTruthy();
    expect(getByLabelText(action)).toBeTruthy();
  });

  it.each([
    [{ notifications: false }, 'Bildirimleri aç', 'notification'],
    [{ exactAlarm: false }, 'İzni aç', 'exact_alarm'],
    [{ fullScreenIntent: false }, 'İzni aç', 'fullscreen'],
    [{ batteryOptimizationIgnored: false }, 'Kısıtlamayı kaldır', 'battery'],
  ])(
    'eylem düğmesi eksik iznin ayarını açar ve dönüşte yeniden denetlenmesini bildirir',
    async (missing, action, setting) => {
      givenPermissions(missing);
      const { getByLabelText } = render(<AlarmHealthBanner />);

      await act(async () => {
        fireEvent.press(getByLabelText(action));
      });

      expect(notifySettingsOpened).toHaveBeenCalledTimes(1);
      expect(openOEMShieldSetting).toHaveBeenCalledWith(setting);
    }
  );

  it('Kapat uyarıyı gizler ve aynı oturumda yeniden çizimde geri gelmez', () => {
    givenPermissions({ notifications: false });
    const { getByLabelText, queryByTestId, rerender } = render(<AlarmHealthBanner />);

    fireEvent.press(getByLabelText('Kapat'));
    expect(queryByTestId('alarm-health-banner')).toBeNull();

    rerender(<AlarmHealthBanner language="tr" />);
    expect(queryByTestId('alarm-health-banner')).toBeNull();
  });

  it('İngilizce dilde metinler ve Kapat düğmesi İngilizcedir', () => {
    givenPermissions({ notifications: false });
    const { getByText, getByLabelText } = render(<AlarmHealthBanner language="en" />);

    expect(getByText('Notifications are off')).toBeTruthy();
    expect(getByLabelText('Turn on notifications')).toBeTruthy();
    expect(getByLabelText('Dismiss')).toBeTruthy();
  });
});
