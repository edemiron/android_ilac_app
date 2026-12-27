import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';

jest.mock('react-native', () => {
  const React = require('react');
  const host =
    (name: string) =>
    ({ children, ...props }: any) =>
      React.createElement(name, props, children);
  return {
    StyleSheet: {
      create: <T,>(styles: T): T => styles,
      flatten: <T,>(styles: T): T => styles,
      hairlineWidth: 1,
    },
    Platform: { OS: 'android' },
    View: host('View'),
    Text: host('Text'),
    TouchableOpacity: host('TouchableOpacity'),
    Pressable: host('Pressable'),
    ScrollView: host('ScrollView'),
    KeyboardAvoidingView: host('KeyboardAvoidingView'),
    ActivityIndicator: host('ActivityIndicator'),
    // Kapalı sayfa içeriğini çizmez (gerçek Modal gibi).
    Modal: ({ visible, children }: any) =>
      visible ? React.createElement('Modal', null, children) : null,
    Switch: host('Switch'),
    Linking: { openSettings: jest.fn() },
  };
});

jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');

jest.mock('../../components/common/MotiPressable', () => {
  const React = require('react');
  return {
    MotiPressable: ({ children, ...props }: any) =>
      React.createElement('TouchableOpacity', props, children),
  };
});

jest.mock('../../contexts/ThemeContext', () => {
  const { mockUseTheme } = require('../helpers/themeMock');
  return {
    ...(jest.requireActual('../../contexts/ThemeContext') as object),
    useTheme: () => mockUseTheme(),
  };
});

jest.mock('../../contexts/AlertContext', () => ({
  useAlert: () => ({
    showAlert: jest.fn(),
    showError: jest.fn(),
    showInfo: jest.fn(),
  }),
}));

const mockPreview = jest.fn();
const mockStop = jest.fn();
jest.mock('../../utils/alarmSoundManager', () => ({
  ALARM_SOUND_LIST: [
    {
      id: 'radar',
      nameTr: 'Radar',
      nameEn: 'Radar',
      descriptionTr: 'Dijital alarm',
      descriptionEn: 'Digital alarm',
    },
    {
      id: 'soft_chime',
      nameTr: 'Yumuşak çan',
      nameEn: 'Soft chime',
      descriptionTr: 'Sakin',
      descriptionEn: 'Calm',
    },
  ],
  getSoundDisplayName: () => 'Radar',
  previewAlarmSound: (...args: unknown[]) => mockPreview(...args),
  stopAlarmSound: () => mockStop(),
}));

let mockShieldStatus: Record<string, unknown> = { fullScreenIntent: true };
jest.mock('../../hooks/useOemShieldStatus', () => ({
  useOemShieldStatus: () => ({ status: mockShieldStatus, isResolved: true }),
}));

jest.mock('../../components/settings', () => {
  const React = require('react');
  return {
    SettingsSection: ({ title, children }: any) =>
      React.createElement('View', { testID: 'settings-section' }, [
        React.createElement('Text', { key: 'title' }, title),
        children,
      ]),
    SettingRow: ({ label, value, description, onPress, rightElement }: any) =>
      React.createElement('TouchableOpacity', { testID: `setting-row-${label}`, onPress }, [
        React.createElement('Text', { key: 'label' }, label),
        value ? React.createElement('Text', { key: 'val' }, value) : null,
        React.createElement('Text', { key: 'desc' }, description),
        rightElement ? React.cloneElement(rightElement, { key: 'right' }) : null,
      ]),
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
  const mockGoToDiagnostics = jest.fn();

  const baseSettings: any = {
    alarmSound: 'radar',
    alarmVolume: 80,
    snoozeDuration: 5,
    maxSnoozeCount: 3,
    fullScreenAlarmEnabled: true,
  };

  const renderSection = (pickerState: Record<string, boolean> = {}) =>
    render(
      <NotificationsSection
        settings={baseSettings}
        updateSettings={mockUpdateSettings}
        pickerState={pickerState}
        togglePicker={mockTogglePicker}
        closePicker={mockClosePicker}
        navigation={mockNavigation}
        language="tr"
        onBatteryPress={mockBatteryPress}
        onGoToDiagnostics={mockGoToDiagnostics}
      />
    );

  beforeEach(() => {
    jest.clearAllMocks();
    mockShieldStatus = { fullScreenIntent: true };
  });

  it('bölüm başlığı ve satırlar cümle düzeninde; ikinci satır şimdiki değeri söyler', () => {
    const { getByText, queryByText } = renderSection();

    expect(getByText('Alarm ve ses')).toBeTruthy();
    expect(getByText('Alarm melodisi')).toBeTruthy();
    expect(getByText('Radar')).toBeTruthy();
    expect(getByText('Ses seviyesi')).toBeTruthy();
    expect(getByText('%80')).toBeTruthy();
    expect(getByText('Kilit ekranında tam ekran alarm')).toBeTruthy();
    expect(getByText('Erteleme')).toBeTruthy();
    expect(getByText('5 dk, en çok 3 kez')).toBeTruthy();
    expect(getByText('Hatırlatmalarda ilaç adını gizle')).toBeTruthy();
    expect(getByText('Sesli bildirimler')).toBeTruthy();
    expect(getByText('Pil ve güç ayarı')).toBeTruthy();
    // Bakıcı satırı "Yakınlarım ve acil durum" bölümüne taşındı.
    expect(queryByText(/bakıcı takibi/i)).toBeNull();
  });

  it('erteleme sayfası: süre ve en çok kaç kez çipleri radio rolüyle hemen kaydeder', () => {
    const { getByTestId, getByText, getByLabelText, queryByText } = renderSection();

    expect(queryByText('Erteleme süresi')).toBeNull();
    fireEvent.press(getByTestId('setting-row-Erteleme'));
    expect(getByText('Erteleme süresi')).toBeTruthy();

    const selected = getByLabelText('5 dk');
    expect(selected.props.accessibilityRole).toBe('radio');
    expect(selected.props.accessibilityState.checked).toBe(true);
    expect(getByLabelText('10 dk').props.accessibilityState.checked).toBe(false);

    fireEvent.press(getByText('10 dk'));
    expect(mockUpdateSettings).toHaveBeenCalledWith({ snoozeDuration: 10 });

    fireEvent.press(getByText('5 kez'));
    expect(mockUpdateSettings).toHaveBeenCalledWith({ maxSnoozeCount: 5 });

    fireEvent.press(getByText('Tamam'));
    expect(queryByText('Erteleme süresi')).toBeNull();
  });

  it('melodi sayfası: dokununca kaydeder ve önizler, açık kalır; Tamam sesi durdurup kapatır', () => {
    const { getByText, getByLabelText } = renderSection({ showSoundPicker: true });

    fireEvent.press(getByText('Yumuşak çan'));
    expect(mockUpdateSettings).toHaveBeenCalledWith({ alarmSound: 'soft_chime' });
    expect(mockPreview).toHaveBeenCalledWith(80, 'soft_chime', 2500);
    expect(mockClosePicker).not.toHaveBeenCalled();

    // Seçmeden dinleme: ayar değişmez.
    mockUpdateSettings.mockClear();
    fireEvent.press(getByLabelText('Radar: dinle'));
    expect(mockPreview).toHaveBeenLastCalledWith(80, 'radar', 2500);
    expect(mockUpdateSettings).not.toHaveBeenCalled();

    mockStop.mockClear();
    fireEvent.press(getByText('Tamam'));
    expect(mockStop).toHaveBeenCalledTimes(1);
    expect(mockClosePicker).toHaveBeenCalledWith('showSoundPicker');
  });

  it('ses seviyesi sayfası: seçilen seviyeyi kaydeder ve o seviyede çalar', () => {
    const { getByText } = renderSection({ showVolumePicker: true });

    fireEvent.press(getByText('%50, orta'));
    expect(mockUpdateSettings).toHaveBeenCalledWith({ alarmVolume: 50 });
    expect(mockPreview).toHaveBeenCalledWith(50, 'radar', 2000);

    fireEvent.press(getByText('Tamam'));
    expect(mockStop).toHaveBeenCalled();
    expect(mockClosePicker).toHaveBeenCalledWith('showVolumePicker');
  });

  it('melodi ve ses satırları sayfayı controller üzerinden açar', () => {
    const { getByTestId } = renderSection();

    fireEvent.press(getByTestId('setting-row-Alarm melodisi'));
    expect(mockTogglePicker).toHaveBeenCalledWith('showSoundPicker');
    fireEvent.press(getByTestId('setting-row-Ses seviyesi'));
    expect(mockTogglePicker).toHaveBeenCalledWith('showVolumePicker');
  });

  it('tam ekran izni kapalıyken uyarı satırın altında görünür; ayrıntı sayfası teste götürür', () => {
    mockShieldStatus = { fullScreenIntent: false };
    const { getAllByText, getByTestId, getByText } = renderSection();

    expect(getAllByText(/Tam ekran bildirim izni kapalı/).length).toBe(1);

    fireEvent.press(getByTestId('setting-row-Kilit ekranında tam ekran alarm'));
    // Sayfa açıkken uyarı hem satırın altında hem sayfada durur.
    expect(getAllByText(/Tam ekran bildirim izni kapalı/).length).toBe(2);

    fireEvent.press(getByText('Alarmı test et'));
    expect(mockGoToDiagnostics).toHaveBeenCalledTimes(1);
    expect(getAllByText(/Tam ekran bildirim izni kapalı/).length).toBe(1);
  });

  it('izin açıkken uyarı görünmez', () => {
    const { queryByText } = renderSection();
    expect(queryByText(/Tam ekran bildirim izni kapalı/)).toBeNull();
  });

  it('sesli bildirim ve pil satırları eski hedeflerine gider', () => {
    const { getByTestId } = renderSection();

    fireEvent.press(getByTestId('setting-row-Sesli bildirimler'));
    expect(mockNavigation.navigate).toHaveBeenCalledWith('TtsSettings');

    fireEvent.press(getByTestId('setting-row-Pil ve güç ayarı'));
    expect(mockBatteryPress).toHaveBeenCalledTimes(1);
  });
});
