/**
 * AccountSection — tehlike satırları (Çıkış Yap / Hesabımı ve Verilerimi Sil) tema
 * `error` token'ını kullanır. Sabit #DC2626 koyu kartta (#1E293B) 3,03:1 kalıyordu.
 */
import React from 'react';
import { render } from '@testing-library/react-native';

jest.mock('react-native', () => {
  const React = require('react');
  return {
    StyleSheet: { create: <T,>(s: T): T => s, flatten: <T,>(s: T): T => s },
    ActivityIndicator: 'ActivityIndicator',
    View: ({ children, ...props }: any) => React.createElement('View', props, children),
  };
});
jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');

jest.mock('../../../components/settings/SettingsSection', () => {
  const React = require('react');
  return {
    SettingsSection: ({ children }: any) => React.createElement('View', null, children),
  };
});
jest.mock('../../../components/settings/SettingRow', () => {
  const React = require('react');
  return {
    SettingRow: ({ label, labelColor, icon, chevronColor }: any) =>
      React.createElement('View', { testID: `row-${label}`, labelColor, icon, chevronColor }),
  };
});

let mockIsDark = false;
jest.mock('../../../contexts/ThemeContext', () => {
  const { mockUseTheme } = require('../../helpers/themeMock');
  return {
    ...(jest.requireActual('../../../contexts/ThemeContext') as object),
    useTheme: () => mockUseTheme(undefined, mockIsDark),
  };
});
jest.mock('../../../contexts/LanguageContext', () => ({
  useLanguage: () => ({ language: 'tr' }),
}));

import { AccountSection } from '../../../components/settings/AccountSection';
import { darkColors, lightColors } from '../../../contexts/ThemeContext';
import { contrastRatio } from '../../../theme/contrast';

const renderSection = (dark: boolean) => {
  mockIsDark = dark;
  const utils = render(
    <AccountSection
      userEmail="a@b.c"
      lastSyncFormatted="-"
      isSyncing={false}
      onSyncPress={jest.fn()}
      onLogoutPress={jest.fn()}
      onDeleteAccountPress={jest.fn()}
    />
  );
  mockIsDark = false;
  return utils;
};

describe('AccountSection tehlike rengi', () => {
  it.each([
    ['koyu', true, darkColors],
    ['açık', false, lightColors],
  ])('%s temada silme ve çıkış satırları colors.error kullanır, kartta >= 4,5:1', (_l, dark, p) => {
    const { getByTestId } = renderSection(dark);
    for (const label of ['Hesabımı ve Verilerimi Sil', 'Çıkış Yap']) {
      const row = getByTestId(`row-${label}`);
      expect(row.props.labelColor).toBe(p.error);
      expect(row.props.chevronColor).toBe(p.error);
      expect(row.props.icon.color).toBe(p.error);
    }
    expect(contrastRatio(p.error, p.card) ?? 0).toBeGreaterThanOrEqual(4.5);
  });

  it('eski sabit #DC2626 koyu kartta 4,5:1 altındaydı (3,03:1)', () => {
    expect(contrastRatio('#DC2626', darkColors.card) ?? 0).toBeLessThan(4.5);
  });
});
