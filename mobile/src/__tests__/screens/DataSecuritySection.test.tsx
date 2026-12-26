/**
 * Eski DataSecuritySection dört bölüme ayrıldı: Yakınlarım ve acil durum, Sağlık araçları,
 * Yedek ve veri, oturum/hesap silme bloğu. Satırların eylemleri burada kilitlenir.
 */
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
        title ? React.createElement('Text', { key: 'title' }, title) : null,
        children,
      ]),
    SettingRow: ({ label, description, onPress, destructive, icon }: any) =>
      React.createElement(
        'TouchableOpacity',
        { testID: `setting-row-${label}`, onPress, destructive, icon },
        [
          React.createElement('Text', { key: 'label' }, label),
          React.createElement('Text', { key: 'desc' }, description),
        ]
      ),
  };
});

import { BackupSection } from '../../screens/SettingsScreen/components/BackupSection';
import { CareSection } from '../../screens/SettingsScreen/components/CareSection';
import { HealthToolsSection } from '../../screens/SettingsScreen/components/HealthToolsSection';
import { SessionSection } from '../../screens/SettingsScreen/components/SessionSection';

describe('Ayarlar: sağlık araçları, yedek, yakınlar ve oturum bölümleri', () => {
  const mockNavigation: any = {
    navigate: jest.fn(),
  };
  const mockOnExportBackup = jest.fn();
  const mockOnImportBackup = jest.fn();
  const mockOnDeleteAccount = jest.fn();
  const mockOnLogout = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('sağlık araçları satırları doğru ekranlara gider; bakıcı satırı burada yinelenmez', () => {
    const { getByTestId, getByText, queryByText } = render(
      <HealthToolsSection navigation={mockNavigation} language="tr" />
    );

    expect(getByText('Sağlık araçları')).toBeTruthy();
    expect(queryByText('Aile ve bakıcı takibi')).toBeNull();

    fireEvent.press(getByTestId('setting-row-Nöbetçi eczaneler ve reçetelerim'));
    expect(mockNavigation.navigate).toHaveBeenCalledWith('DutyPharmacy');

    fireEvent.press(getByTestId('setting-row-İlaç etkileşim kontrolü'));
    expect(mockNavigation.navigate).toHaveBeenCalledWith('Interactions');

    fireEvent.press(getByTestId('setting-row-Doktor ve eczacı PDF raporu'));
    expect(mockNavigation.navigate).toHaveBeenCalledWith('Statistics');
  });

  it('yedek ve veri: yedekle ve geri yükle satırları kendi eylemini çağırır', () => {
    const { getByTestId, getByText } = render(
      <BackupSection
        onExportBackup={mockOnExportBackup}
        onImportBackup={mockOnImportBackup}
        language="tr"
      />
    );

    expect(getByText('Yedek ve veri')).toBeTruthy();

    fireEvent.press(getByTestId('setting-row-Yedekle ve aktar'));
    expect(mockOnExportBackup).toHaveBeenCalledTimes(1);
    expect(mockOnImportBackup).not.toHaveBeenCalled();

    fireEvent.press(getByTestId('setting-row-Yedekten geri yükle'));
    expect(mockOnImportBackup).toHaveBeenCalledTimes(1);
  });

  it('yakınlarım ve acil durum: bakıcı ekranına gider, tıbbi kimlik kartını açar', () => {
    const onMedicalId = jest.fn();
    const { getByTestId } = render(
      <CareSection navigation={mockNavigation} language="tr" onMedicalIdPress={onMedicalId} />
    );

    fireEvent.press(getByTestId('setting-row-Aile ve bakıcı takibi'));
    expect(mockNavigation.navigate).toHaveBeenCalledWith('Caregiver');

    fireEvent.press(getByTestId('setting-row-Acil tıbbi kimlik kartı'));
    expect(onMedicalId).toHaveBeenCalledTimes(1);
  });

  it('hesap silme satırı yalnız onDeleteAccountPress verilirse çizilir ve yıkıcıdır', () => {
    const user = { email: 'a@b.c' };
    const { queryByText, getByTestId, rerender } = render(
      <SessionSection user={user} onLogout={mockOnLogout} language="tr" />
    );

    expect(queryByText('Hesabımı ve verilerimi sil')).toBeNull();

    rerender(
      <SessionSection
        user={user}
        onLogout={mockOnLogout}
        language="tr"
        onDeleteAccountPress={mockOnDeleteAccount}
      />
    );

    const row = getByTestId('setting-row-Hesabımı ve verilerimi sil');
    // Kırmızı, satırın `destructive` bayrağından gelir (SettingRow tema error rengini kullanır).
    expect(row.props.destructive).toBe(true);
    fireEvent.press(row);
    expect(mockOnDeleteAccount).toHaveBeenCalledTimes(1);
  });

  it('oturum açıkken "Oturumu kapat" yıkıcı; misafirde "Giriş yap" yıkıcı değil', () => {
    const signedIn = render(
      <SessionSection user={{ email: 'a@b.c' }} onLogout={mockOnLogout} language="tr" />
    );
    const signOut = signedIn.getByTestId('setting-row-Oturumu kapat');
    expect(signOut.props.destructive).toBe(true);
    fireEvent.press(signOut);
    expect(mockOnLogout).toHaveBeenCalledTimes(1);
    signedIn.unmount();

    const guest = render(<SessionSection user={null} onLogout={mockOnLogout} language="tr" />);
    const signIn = guest.getByTestId('setting-row-Giriş yap ya da kaydol');
    expect(signIn.props.destructive).toBeFalsy();
    fireEvent.press(signIn);
    expect(mockOnLogout).toHaveBeenCalledTimes(2);
  });
});
