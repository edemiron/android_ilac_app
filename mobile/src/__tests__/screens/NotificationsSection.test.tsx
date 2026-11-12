import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';

jest.mock('react-native', () => {
  const React = require('react');
  return {
    StyleSheet: {
      create: <T,>(styles: T): T => styles,
      flatten: <T,>(styles: T): T => styles,
      hairlineWidth: 1,
    },
    Platform: { OS: 'android' },
    View: ({ children, testID, ...props }: any) =>
      React.createElement('View', { testID, ...props }, children),
    Text: ({ children, testID, ...props }: any) =>
      React.createElement('Text', { testID, ...props }, children),
    TouchableOpacity: ({ children, onPress, testID, ...props }: any) =>
      React.createElement('TouchableOpacity', { onPress, testID, ...props }, children),
    Switch: ({ value, onValueChange, testID, ...props }: any) =>
      React.createElement('Switch', { value, onValueChange, testID, ...props }),
    Linking: { openSettings: jest.fn() },
  };
});

jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');

jest.mock('../../contexts/AlertContext', () => ({
  useAlert: () => ({
    showAlert: jest.fn(),
    showError: jest.fn(),
    showInfo: jest.fn(),
  }),
}));

jest.mock('../../utils/alarmSoundManager', () => ({
  ALARM_SOUND_LIST: [
    { id: 'radar', nameTr: 'Radar', nameEn: 'Radar', icon: 'alarm', color: '#EF4444' },
  ],
  getSoundDisplayName: () => 'Radar',
  previewAlarmSound: jest.fn(),
  stopAlarmSound: jest.fn(),
}));

jest.mock('../../hooks/useOemShieldStatus', () => ({
  useOemShieldStatus: () => ({
    status: { isProtected: true, canScheduleExactAlarms: true },
    isResolved: true,
  }),
}));

jest.mock('../../components/settings', () => {
  const React = require('react');
  return {
    SettingsSection: ({ title, children }: any) =>
      React.createElement('View', { testID: 'settings-section' }, [
        React.createElement('Text', { key: 'title' }, title),
        children,
      ]),
    SettingRow: ({ label, value, description, onPress }: any) =>
      React.createElement(
        'TouchableOpacity',
        { testID: `setting-row-${label}`, onPress },
        [
          React.createElement('Text', { key: 'label' }, label),
          value ? React.createElement('Text', { key: 'val' }, value) : null,
          React.createElement('Text', { key: 'desc' }, description),
        ]
      ),
  };
});

import { NotificationsSection } from '../../screens/SettingsScreen/components/NotificationsSection';

describe('NotificationsSection', () => {
  const mockNavigation: any = {
    navigate: jest.fn(),
  };
  const mockUpdateSettings = jest.fn();
  const mockTogglePicker = jest.fn();
  const mockClosePicker = jest.fn();
  const mockBatteryPress = jest.fn();

  const baseSettings: any = {
    alarmSound: 'radar',
    alarmVolume: 80,
    snoozeDuration: 5,
    maxSnoozeCount: 3,
    fullScreenAlarmEnabled: true,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders alarm settings and snooze row', () => {
    const { getByText } = render(
      <NotificationsSection
        settings={baseSettings}
        updateSettings={mockUpdateSettings}
        pickerState={{}}
        togglePicker={mockTogglePicker}
        closePicker={mockClosePicker}
        isDark={false}
        navigation={mockNavigation}
        language="tr"
        onBatteryPress={mockBatteryPress}
      />
    );

    expect(getByText('Alarm Melodisi')).toBeTruthy();
    expect(getByText('Alarm Erteleme (Snooze)')).toBeTruthy();
    expect(getByText('5 dk • 3 tekrar')).toBeTruthy();
    expect(getByText('Aile & Bakıcı Takibi')).toBeTruthy();
    expect(getByText('Sesli Bildirimler (TTS)')).toBeTruthy();
    expect(getByText('Pil & Güç Optimizasyonu')).toBeTruthy();
  });

  it('toggles snooze drawer and allows changing snoozeDuration and maxSnoozeCount', () => {
    const { getByTestId, getByText } = render(
      <NotificationsSection
        settings={baseSettings}
        updateSettings={mockUpdateSettings}
        pickerState={{}}
        togglePicker={mockTogglePicker}
        closePicker={mockClosePicker}
        isDark={false}
        navigation={mockNavigation}
        language="tr"
        onBatteryPress={mockBatteryPress}
      />
    );

    // Click Snooze setting row to open drawer
    fireEvent.press(getByTestId('setting-row-Alarm Erteleme (Snooze)'));

    // Drawer header should appear
    expect(getByText('ERTELEME & TEKRAR KONTROLÜ')).toBeTruthy();

    // Select 10 dk duration
    fireEvent.press(getByText('10 dk'));
    expect(mockUpdateSettings).toHaveBeenCalledWith({ snoozeDuration: 10 });

    // Select 5 kez count
    fireEvent.press(getByText('5 kez'));
    expect(mockUpdateSettings).toHaveBeenCalledWith({ maxSnoozeCount: 5 });
  });

  it('navigates to Caregiver and TtsSettings on respective row presses', () => {
    const { getByTestId } = render(
      <NotificationsSection
        settings={baseSettings}
        updateSettings={mockUpdateSettings}
        pickerState={{}}
        togglePicker={mockTogglePicker}
        closePicker={mockClosePicker}
        isDark={false}
        navigation={mockNavigation}
        language="tr"
        onBatteryPress={mockBatteryPress}
      />
    );

    fireEvent.press(getByTestId('setting-row-Aile & Bakıcı Takibi'));
    expect(mockNavigation.navigate).toHaveBeenCalledWith('Caregiver');

    fireEvent.press(getByTestId('setting-row-Sesli Bildirimler (TTS)'));
    expect(mockNavigation.navigate).toHaveBeenCalledWith('TtsSettings');

    fireEvent.press(getByTestId('setting-row-Pil & Güç Optimizasyonu'));
    expect(mockBatteryPress).toHaveBeenCalledTimes(1);
  });
});
