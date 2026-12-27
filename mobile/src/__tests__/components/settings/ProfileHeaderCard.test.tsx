import React from 'react';
import { render } from '@testing-library/react-native';

jest.mock('react-native', () => ({
  StyleSheet: { create: <T,>(s: T): T => s, flatten: <T,>(s: T): T => s, hairlineWidth: 1 },
  Platform: { OS: 'android' },
  View: 'View',
  Text: 'Text',
  Image: 'Image',
  TouchableOpacity: 'TouchableOpacity',
  ActivityIndicator: 'ActivityIndicator',
  useWindowDimensions: () => ({ width: 390, height: 844, scale: 1, fontScale: 1 }),
}));
jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
jest.mock('../../../contexts/LanguageContext', () => ({
  useLanguage: () => ({ language: 'tr' }),
}));
jest.mock('../../../contexts/ThemeContext', () => ({
  useTheme: () => ({ colors: { text: '#0F172A', card: '#FFFFFF' }, isDark: false }),
}));

import { ProfileHeaderCard } from '../../../components/settings/ProfileHeaderCard';

describe('ProfileHeaderCard: eşitleme durumu', () => {
  const ciz = (isSynced: boolean) =>
    render(
      <ProfileHeaderCard
        displayName="Ayşe Yılmaz"
        isPremium={false}
        isSynced={isSynced}
        onPremiumPress={jest.fn()}
      />
    );

  it('misafire bulut eşitlemesi açık demez', () => {
    const { queryByText, getByText } = ciz(false);
    expect(queryByText(/bulut eşitlemesi açık/)).toBeNull();
    expect(getByText(/veriler yalnız bu telefonda/)).toBeTruthy();
  });

  it('giriş yapılmış hesapta eşitlemenin açık olduğunu yazar', () => {
    expect(ciz(true).getByText(/bulut eşitlemesi açık/)).toBeTruthy();
  });
});
