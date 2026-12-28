import React from 'react';
import { render } from '@testing-library/react-native';
import DutyPharmacyScreen from '../../screens/DutyPharmacyScreen';

const mockGoBack = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    goBack: mockGoBack,
    navigate: jest.fn(),
  }),
}));

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

// Ortak Chip sahte MotiPressable ile cizilir (animasyon kutuphanesi test disi).
jest.mock('../../components/common/MotiPressable', () => {
  const ReactLocal = require('react');
  return {
    MotiPressable: (props: { children?: React.ReactNode; [k: string]: unknown }) =>
      ReactLocal.createElement('MotiPressable', props, props.children),
  };
});

jest.mock('expo-location', () => ({
  requestForegroundPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
  getCurrentPositionAsync: jest.fn().mockResolvedValue({
    coords: { latitude: 40.9872, longitude: 29.0284 },
  }),
}));

jest.mock('react-native', () => ({
  View: 'View',
  Text: 'Text',
  TextInput: 'TextInput',
  TouchableOpacity: 'TouchableOpacity',
  Modal: ({ children, visible }: { children: React.ReactNode; visible: boolean }) =>
    visible ? children : null,
  KeyboardAvoidingView: ({ children }: { children: React.ReactNode }) => children,
  ScrollView: ({ children }: { children: React.ReactNode }) => children,
  Platform: { OS: 'android', select: (obj: Record<string, unknown>) => obj.android || obj.default },
  Linking: {
    openURL: jest.fn().mockResolvedValue(true),
    canOpenURL: jest.fn().mockResolvedValue(true),
  },
  NativeModules: {
    WidgetDataModule: {
      setWidgetData: jest.fn(),
    },
  },
  FlatList: ({
    data,
    renderItem,
    ListEmptyComponent,
    ListHeaderComponent,
  }: {
    data: Array<{ id?: string }>;
    renderItem: (info: { item: unknown; index: number }) => React.ReactNode;
    ListEmptyComponent?: React.ReactNode;
    ListHeaderComponent?: React.ReactNode;
  }) => {
    const React = require('react');
    if (!data || data.length === 0)
      return ListEmptyComponent ? React.createElement('View', null, ListEmptyComponent) : null;
    return React.createElement(
      'View',
      null,
      ListHeaderComponent,
      data.map((item, index) =>
        React.createElement('View', { key: item.id || index }, renderItem({ item, index }))
      )
    );
  },
  ActivityIndicator: 'ActivityIndicator',
  StyleSheet: { create: <T,>(s: T): T => s, flatten: <T,>(s: T): T => s },
}));
jest.mock('../../contexts/AlertContext', () => ({
  useAlert: () => ({ showAlert: jest.fn() }),
}));

jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');

jest.mock('../../contexts/ThemeContext', () => ({
  useTheme: () => ({
    colors: {
      background: '#fff',
      card: '#fff',
      border: '#e2e8f0',
      text: '#0f172a',
      textSecondary: '#64748b',
      textMuted: '#94a3b8',
      primary: '#0f766e',
    },
    isDark: false,
  }),
}));

jest.mock('../../contexts/LanguageContext', () => ({
  useLanguage: () => ({
    language: 'tr',
    t: (key: string) => key,
  }),
}));

describe('DutyPharmacyScreen', () => {
  it('renders title and search bar', async () => {
    const { getAllByText, getByPlaceholderText } = render(<DutyPharmacyScreen />);

    expect(getAllByText('Nöbetçi eczaneler').length).toBeGreaterThan(0);
    expect(getByPlaceholderText('Eczane, ilçe veya mahalle ara...')).toBeTruthy();
  });

  it('uydurma eczane GOSTERMEZ; durust bos durum ve harita aramasi sunar', async () => {
    const { findByText, queryByText } = render(<DutyPharmacyScreen />);

    expect(await findByText('Güncel nöbetçi eczane listesi uygulamada yok')).toBeTruthy();
    expect(await findByText('Haritada nöbetçi eczane ara')).toBeTruthy();
    // Eskiden elle yazilmis / konumdan uretilmis sahte eczaneler listeleniyordu.
    expect(queryByText('Kadıköy Şifa Eczanesi')).toBeNull();
    expect(queryByText(/Şifa Eczanesi/)).toBeNull();
  });

  it('renders prescription tab button', async () => {
    const { getByText } = render(<DutyPharmacyScreen />);

    expect(getByText('Reçetelerim')).toBeTruthy();
  });

  it('gorunum secici 2 sekme: tab rolu, secili sekme isaretli; baslikta geri dugmesi', () => {
    const { UNSAFE_root } = render(<DutyPharmacyScreen />);
    const tabs = UNSAFE_root.findAllByType('TouchableOpacity' as never).filter(
      (n: { props: { accessibilityRole?: string } }) => n.props.accessibilityRole === 'tab'
    );
    expect(tabs).toHaveLength(2);
    expect(tabs[0].props.accessibilityState.selected).toBe(true);
    expect(tabs[1].props.accessibilityState.selected).toBe(false);

    const labels = UNSAFE_root.findAllByType('TouchableOpacity' as never).map(
      (n: { props: { accessibilityLabel?: string } }) => n.props.accessibilityLabel
    );
    expect(labels).toContain('Geri');
  });
});
