import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';

jest.mock('react-native', () => {
  const React = require('react');
  return {
    StyleSheet: {
      create: <T,>(styles: T): T => styles,
      flatten: <T,>(styles: T): T => styles,
    },
    Platform: { OS: 'android' },
    View: ({ children, testID, ...props }: any) =>
      React.createElement('View', { testID, ...props }, children),
    Text: ({ children, testID, ...props }: any) =>
      React.createElement('Text', { testID, ...props }, children),
    TouchableOpacity: ({ children, onPress, testID, ...props }: any) =>
      React.createElement('TouchableOpacity', { onPress, testID, ...props }, children),
  };
});

jest.mock('../../components/settings', () => {
  const React = require('react');
  return {
    SettingsSection: ({ title, children }: any) =>
      React.createElement('View', { testID: 'settings-section' }, [
        React.createElement('Text', { key: 'title' }, title),
        children,
      ]),
    SettingRow: ({ label, description, onPress, labelColor, icon, chevronColor }: any) =>
      React.createElement(
        'TouchableOpacity',
        { testID: `setting-row-${label}`, onPress, labelColor, icon, chevronColor },
        [
          React.createElement('Text', { key: 'label' }, label),
          React.createElement('Text', { key: 'desc' }, description),
        ]
      ),
  };
});

let mockIsDark = false;
jest.mock('../../contexts/ThemeContext', () => {
  const { mockUseTheme } = require('../helpers/themeMock');
  return {
    ...(jest.requireActual('../../contexts/ThemeContext') as object),
    useTheme: () => mockUseTheme(undefined, mockIsDark),
  };
});

import { contrastRatio } from '../../theme/contrast';
import { darkColors, lightColors } from '../../contexts/ThemeContext';
import { DataSecuritySection } from '../../screens/SettingsScreen/components/DataSecuritySection';

describe('DataSecuritySection', () => {
  const mockNavigation: any = {
    navigate: jest.fn(),
  };
  const mockOnExportBackup = jest.fn();
  const mockOnImportBackup = jest.fn();
  const mockOnDeleteAccount = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders all primary health and data rows without duplicate caregiver row', () => {
    const { getByText, queryByText } = render(
      <DataSecuritySection
        onExportBackup={mockOnExportBackup}
        onImportBackup={mockOnImportBackup}
        navigation={mockNavigation}
        language="tr"
      />
    );

    expect(getByText('Veri Yedekleme & Aktarım')).toBeTruthy();
    expect(getByText('Yedekten Geri Yükle')).toBeTruthy();
    expect(getByText('Nöbetçi Eczaneler & Reçetelerim')).toBeTruthy();
    expect(getByText('İlaç Etkileşim Kontrolü')).toBeTruthy();
    expect(getByText('Doktor & Eczacı PDF Raporu')).toBeTruthy();

    // Duplicate Caregiver row must NOT be in DataSecuritySection
    expect(queryByText('Aile & Bakıcı Takibi')).toBeNull();
  });

  it('calls onExportBackup when export row is pressed', () => {
    const { getByTestId } = render(
      <DataSecuritySection
        onExportBackup={mockOnExportBackup}
        onImportBackup={mockOnImportBackup}
        navigation={mockNavigation}
        language="tr"
      />
    );

    fireEvent.press(getByTestId('setting-row-Veri Yedekleme & Aktarım'));
    expect(mockOnExportBackup).toHaveBeenCalledTimes(1);
  });

  it('calls onImportBackup when restore row is pressed', () => {
    const { getByTestId } = render(
      <DataSecuritySection
        onExportBackup={mockOnExportBackup}
        onImportBackup={mockOnImportBackup}
        navigation={mockNavigation}
        language="tr"
      />
    );

    fireEvent.press(getByTestId('setting-row-Yedekten Geri Yükle'));
    expect(mockOnImportBackup).toHaveBeenCalledTimes(1);
  });

  it('renders delete account row only when onDeleteAccountPress is provided', () => {
    const { queryByText, rerender } = render(
      <DataSecuritySection
        onExportBackup={mockOnExportBackup}
        onImportBackup={mockOnImportBackup}
        navigation={mockNavigation}
        language="tr"
      />
    );

    expect(queryByText('Hesabımı ve Verilerimi Sil')).toBeNull();

    rerender(
      <DataSecuritySection
        onExportBackup={mockOnExportBackup}
        onImportBackup={mockOnImportBackup}
        navigation={mockNavigation}
        language="tr"
        onDeleteAccountPress={mockOnDeleteAccount}
      />
    );

    expect(queryByText('Hesabımı ve Verilerimi Sil')).toBeTruthy();
  });

  it.each([
    ['koyu', true, darkColors],
    ['açık', false, lightColors],
  ])(
    "%s temada hesap silme satırı tema error token'ını kullanır ve kartta >= 4,5:1 kalır",
    (_l, dark, palette) => {
      mockIsDark = dark;
      const { getByTestId } = render(
        <DataSecuritySection
          onExportBackup={mockOnExportBackup}
          onImportBackup={mockOnImportBackup}
          navigation={mockNavigation}
          language="tr"
          onDeleteAccountPress={mockOnDeleteAccount}
        />
      );
      mockIsDark = false;

      const row = getByTestId('setting-row-Hesabımı ve Verilerimi Sil');
      expect(row.props.labelColor).toBe(palette.error);
      expect(row.props.chevronColor).toBe(palette.error);
      expect(row.props.icon.color).toBe(palette.error);
      expect(contrastRatio(palette.error, palette.card) ?? 0).toBeGreaterThanOrEqual(4.5);
      // Eski sabit #DC2626 koyu kartta (#1E293B) 3,03:1 idi.
      expect(contrastRatio('#DC2626', darkColors.card) ?? 0).toBeLessThan(4.5);
    }
  );

  it('navigates to proper screens when clinical tool rows are pressed', () => {
    const { getByTestId } = render(
      <DataSecuritySection
        onExportBackup={mockOnExportBackup}
        onImportBackup={mockOnImportBackup}
        navigation={mockNavigation}
        language="tr"
      />
    );

    fireEvent.press(getByTestId('setting-row-Nöbetçi Eczaneler & Reçetelerim'));
    expect(mockNavigation.navigate).toHaveBeenCalledWith('DutyPharmacy');

    fireEvent.press(getByTestId('setting-row-İlaç Etkileşim Kontrolü'));
    expect(mockNavigation.navigate).toHaveBeenCalledWith('Interactions');

    fireEvent.press(getByTestId('setting-row-Doktor & Eczacı PDF Raporu'));
    expect(mockNavigation.navigate).toHaveBeenCalledWith('Statistics');
  });
});
