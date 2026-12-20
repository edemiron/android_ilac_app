/**
 * Kolay Mod ana ekran başlık satırı: büyük yazıda (font_scale 2.0) tarih/karşılama metni
 * ile SOS ve "Standart Mod" düğmeleri yan yana sığmaz, metin 1-3 harflik satırlara
 * bölünürdü. Büyük yazıda düğmeler metnin ALTINA iner; normal yazıda yan yana kalır.
 */
import React from 'react';
import { render } from '@testing-library/react-native';
import { SENIOR_TOUCH_TARGET } from '../../theme/a11y';

let mockFontScale = 1;

jest.mock('react-native', () => ({
  __esModule: true,
  View: 'View',
  Text: 'Text',
  TouchableOpacity: 'TouchableOpacity',
  ScrollView: 'ScrollView',
  ActivityIndicator: 'ActivityIndicator',
  StyleSheet: {
    create: <T,>(s: T): T => s,
    flatten: <T,>(s: T): T => s,
  },
  useWindowDimensions: () => ({ width: 360, height: 800, scale: 3, fontScale: mockFontScale }),
}));

jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
jest.mock('react-native-haptic-feedback', () => ({ trigger: jest.fn() }));
jest.mock('../../utils/speech', () => ({
  speakMedicineReminder: jest.fn().mockResolvedValue(undefined),
  stopSpeaking: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('../../contexts/ThemeContext', () => ({
  useTheme: () => ({
    colors: {
      primary: '#0D9488',
      secondary: '#F43F5E',
      background: '#F8FAFC',
      card: '#FFFFFF',
      border: '#E2E8F0',
      text: '#0F172A',
      textSecondary: '#64748B',
      surfaceContainer: '#F1F5F9',
    },
    isDark: false,
  }),
}));
jest.mock('../../contexts/LanguageContext', () => ({
  useLanguage: () => ({ language: 'tr', t: (k: string) => k }),
}));

import { SeniorHomeView } from '../../screens/HomeScreen/components/SeniorHomeView';

type Flat = Record<string, unknown>;
const flat = (style: unknown): Flat =>
  Object.assign({}, ...[style].flat(Infinity).filter(Boolean)) as Flat;

function renderView() {
  return render(
    <SeniorHomeView
      displayName="Misafir Kullanıcı"
      todayReminders={[]}
      onTakeMedicine={jest.fn()}
      onSnoozeMedicine={jest.fn()}
      onSkipMedicine={jest.fn()}
      onToggleSeniorMode={jest.fn()}
      onSosPress={jest.fn()}
    />
  );
}

/** topBar (ScrollView'in ilk View çocuğu), karşılama bloğu ve düğme satırı. */
function headerParts(r: ReturnType<typeof renderView>) {
  const views = r.UNSAFE_root.findAllByType('View');
  const topBar = views[0];
  const greeting = topBar.props.children[0];
  const actions = topBar.props.children[1];
  return { topBar: flat(topBar.props.style), greeting: flat(greeting.props.style), actions };
}

describe('SeniorHomeView başlık satırı - büyük yazı', () => {
  afterEach(() => {
    mockFontScale = 1;
  });

  it('normal yazıda (1.0) satır yan yana kalır, metin flex:1 + minWidth:0', () => {
    mockFontScale = 1;
    const { topBar, greeting, actions } = headerParts(renderView());
    expect(topBar.flexDirection).toBe('row');
    expect(greeting.flex).toBe(1);
    expect(greeting.minWidth).toBe(0);
    expect(flat(actions.props.style).flexWrap).toBeUndefined();
  });

  it('büyük yazıda (2.0) düğmeler metnin altına iner ve sığmazsa sarar', () => {
    mockFontScale = 2;
    const { topBar, greeting, actions } = headerParts(renderView());
    expect(topBar.flexDirection).toBe('column');
    expect(topBar.alignItems).toBe('stretch');
    // Metin tam genişlikte: düğmeler yatay alanı yemez.
    expect(greeting.flex).toBe(0);
    expect(greeting.alignSelf).toBe('stretch');
    expect(flat(actions.props.style).flexWrap).toBe('wrap');
  });

  it('1.3 eşiğinde de yığılır; 1.2 altında yan yana', () => {
    mockFontScale = 1.3;
    expect(headerParts(renderView()).topBar.flexDirection).toBe('column');
    mockFontScale = 1.2;
    expect(headerParts(renderView()).topBar.flexDirection).toBe('row');
  });

  it('SOS ve Standart Mod düğmeleri 56dp hedefini korur (büyük yazıda da)', () => {
    mockFontScale = 2;
    const r = renderView();
    const sos = r.getByLabelText('Acil yardım, SOS');
    expect(flat(sos.props.style).minHeight).toBe(SENIOR_TOUCH_TARGET);
    const standard = r.getByText('Standart Mod').parent;
    expect(flat(standard?.props.style).minHeight).toBe(SENIOR_TOUCH_TARGET);
  });
});
