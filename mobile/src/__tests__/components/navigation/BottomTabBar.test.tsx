/**
 * BottomTabBar — ana gezinme sözleşmesi: 4 sekme + "Ekle" eylemi.
 */
import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';

let mockLanguage = 'tr';

jest.mock('react-native', () => ({
  __esModule: true,
  View: 'View',
  Text: 'Text',
  TouchableOpacity: 'TouchableOpacity',
  Platform: { OS: 'android' },
  StyleSheet: { create: <T,>(s: T): T => s, flatten: <T,>(s: T): T => s },
}));
jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 24, left: 0, right: 0 }),
}));
jest.mock('../../../contexts/ThemeContext', () => {
  const actual = jest.requireActual('../../../contexts/ThemeContext');
  return { ...actual, useTheme: () => ({ colors: actual.lightColors, isDark: false }) };
});
jest.mock('../../../contexts/LanguageContext', () => ({
  useLanguage: () => ({ language: mockLanguage }),
}));
jest.mock('../../../hooks/useHaptics', () => ({ useHaptics: () => ({ trigger: jest.fn() }) }));

import {
  BottomTabBar,
  type BottomTabBarNavigationProps,
} from '../../../components/navigation/BottomTabBar';
import { lightColors } from '../../../contexts/ThemeContext';

type Host = { props: Record<string, any> };
const ROUTES = ['Home', 'Medicines', 'Statistics', 'Settings'];

function setup(index: number) {
  const navigate = jest.fn();
  const props = {
    state: { index, routes: ROUTES.map(name => ({ key: name, name })) },
    navigation: { navigate },
  } as unknown as BottomTabBarNavigationProps;
  const screen = render(<BottomTabBar {...props} />);
  const items = screen.UNSAFE_getAllByType('TouchableOpacity' as never) as Host[];
  return { navigate, items, ...screen };
}

describe('BottomTabBar', () => {
  beforeEach(() => {
    mockLanguage = 'tr';
  });

  it('sıra ve etiketler: Bugün, İlaçlarım, İlaç ekle, Takvim, Ayarlar', () => {
    const { items } = setup(0);
    expect(items.map(i => i.props.accessibilityLabel)).toEqual([
      'Bugün',
      'İlaçlarım',
      'İlaç ekle',
      'Takvim',
      'Ayarlar',
    ]);
  });

  it('yalnız etkin sekme selected; gözü dolu, ikonu dolgulu biçimde', () => {
    const { items, UNSAFE_getAllByType } = setup(3);
    const tabs = items.filter(i => i.props.accessibilityRole === 'tab');
    expect(tabs.map(t => t.props.accessibilityState.selected)).toEqual([false, false, false, true]);
    const icons = (UNSAFE_getAllByType('Ionicons' as never) as Host[]).map(i => i.props);
    expect(icons.map(i => i.name)).toEqual([
      'home-outline',
      'medical-outline',
      'add',
      'calendar-outline',
      'settings',
    ]);
    expect(icons[4].color).toBe(lightColors.textOnPrimary);
  });

  it('"Ekle" bir eylemdir: button rolü, seçili durumu yok, AddMedicine açar', () => {
    const { items, navigate } = setup(0);
    const add = items[2];
    expect(add.props.accessibilityRole).toBe('button');
    expect(add.props.accessibilityState).toBeUndefined();
    fireEvent.press(add as never);
    expect(navigate).toHaveBeenCalledWith('AddMedicine');
  });

  it('sekmeye dokunmak o rotaya gider; İngilizcede etiketler çevrilir', () => {
    mockLanguage = 'en';
    const { items, navigate } = setup(0);
    fireEvent.press(items[3] as never);
    expect(navigate).toHaveBeenCalledWith('Statistics');
    expect(items[4].props.accessibilityLabel).toBe('Settings');
  });
});
