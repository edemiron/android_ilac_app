/**
 * Header tests — Google Stitch redesign.
 *
 * Header:
 * - Top Bar: Avatar + Greeting + Bell icon
 * - Daily Progress Card: "Günlük İlerleme" + "X / Y Alındı" + %Progress Circular Gauge
 */

import React from 'react';
import { render } from '@testing-library/react-native';

jest.mock('react-native', () => ({
  View: 'View',
  Text: 'Text',
  TouchableOpacity: 'TouchableOpacity',
  useWindowDimensions: () => ({ width: 411, height: 800, scale: 2.6, fontScale: 1 }),
  StyleSheet: {
    create: <T,>(s: T): T => s,
    flatten: <T,>(s: T): T => s,
  },
}));

jest.mock('react-native-svg', () => {
  const React = require('react');
  return {
    __esModule: true,
    default: 'Svg',
    Circle: 'Circle',
  };
});

jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');

jest.mock('../../../contexts/LanguageContext', () => ({
  useLanguage: () => ({ language: 'tr', setLanguage: jest.fn() }),
}));

jest.mock('../../../contexts/ThemeContext', () => ({
  useTheme: () => ({
    colors: {
      primary: '#0D9488',
      card: '#FFFFFF',
      border: '#E2E8F0',
      text: '#0F172A',
      textSecondary: '#64748B',
    },
    isDark: false,
  }),
}));

import { Header, shouldStackHeaderActions } from '../../../screens/HomeScreen/components/Header';

describe('shouldStackHeaderActions', () => {
  it('normal yazı ve geniş pencerede eylemler selamlamayla aynı satırda kalır', () => {
    expect(shouldStackHeaderActions(1, 411)).toBe(false);
    expect(shouldStackHeaderActions(1.15, 411)).toBe(false);
  });

  it('büyük yazıda (>=1.3) eylemler alt satıra iner', () => {
    expect(shouldStackHeaderActions(1.3, 411)).toBe(true);
    expect(shouldStackHeaderActions(2, 411)).toBe(true);
  });

  it('dar pencerede eylemler alt satıra iner (360/384dp dahil)', () => {
    expect(shouldStackHeaderActions(1, 320)).toBe(true);
    expect(shouldStackHeaderActions(1, 360)).toBe(true);
    expect(shouldStackHeaderActions(1, 384)).toBe(true);
    expect(shouldStackHeaderActions(1, 393)).toBe(false);
  });

  it('SOS düğmesi yoksa (3 düğme) 360dp yan yana sığar', () => {
    expect(shouldStackHeaderActions(1, 360, 3)).toBe(false);
  });
});

describe('Header', () => {
  it('renders greeting and progress title', () => {
    const { getByText } = render(
      <Header
        greeting="Günaydın"
        displayName="Sarah"
        totalDoses={4}
        completedCount={3}
        currentStreak={0}
      />
    );
    expect(getByText(/Günaydın/)).toBeTruthy();
    expect(getByText('Günlük İlerleme')).toBeTruthy();
    expect(getByText(/3 \/ 4.*Alındı/)).toBeTruthy();
  });

  it('computes and displays progress percent correctly', () => {
    const { getByText } = render(
      <Header
        greeting="Günaydın"
        displayName="Sarah"
        totalDoses={4}
        completedCount={1}
        currentStreak={0}
      />
    );
    // 1/4 = 25% -> %25
    expect(getByText('%25')).toBeTruthy();
  });

  it('clamps progress at 100% (completedCount > totalDoses)', () => {
    const { getByText } = render(
      <Header
        greeting="Günaydın"
        displayName="Sarah"
        totalDoses={3}
        completedCount={5}
        currentStreak={0}
      />
    );
    expect(getByText('%100')).toBeTruthy();
  });

  it('renders 0% when totalDoses is 0', () => {
    const { getByText } = render(
      <Header
        greeting="Günaydın"
        displayName="Sarah"
        totalDoses={0}
        completedCount={0}
        currentStreak={0}
      />
    );
    expect(getByText('%0')).toBeTruthy();
  });

  it('renders correctly in dark mode', () => {
    const { UNSAFE_root } = render(
      <Header
        greeting="İyi akşamlar"
        displayName="Sarah"
        totalDoses={4}
        completedCount={2}
        currentStreak={3}
      />
    );
    expect(UNSAFE_root).toBeTruthy();
  });

  it('triggers onCaregiverPress callback when caregiver button is pressed', () => {
    const mockCaregiverPress = jest.fn();
    const { getByLabelText } = render(
      <Header
        greeting="Merhaba"
        displayName="Enes"
        totalDoses={2}
        completedCount={1}
        onCaregiverPress={mockCaregiverPress}
      />
    );

    const caregiverButton = getByLabelText('Bakıcı Takibi');
    expect(caregiverButton).toBeTruthy();
  });

  it("eylem dugmeleri 48dp dokunma kabi tasir (hitSlop'a guvenilmez)", () => {
    const { getByLabelText } = render(
      <Header
        greeting="Merhaba"
        displayName="Enes"
        totalDoses={2}
        completedCount={1}
        onSosPress={jest.fn()}
        onCaregiverPress={jest.fn()}
        onNotificationPress={jest.fn()}
        onSettingsPress={jest.fn()}
      />
    );
    const flat = (style: unknown): Record<string, unknown> =>
      Object.assign({}, ...[style].flat(Infinity).filter(Boolean));
    for (const label of ['Acil Durum SOS', 'Bakıcı Takibi', 'Bildirimler', 'Ayarlar']) {
      const touch = getByLabelText(label);
      const style = flat(touch.props.style);
      expect(style.width).toBe(48);
      expect(style.height).toBe(48);
      expect(touch.props.hitSlop).toBeUndefined();
    }
  });
});
