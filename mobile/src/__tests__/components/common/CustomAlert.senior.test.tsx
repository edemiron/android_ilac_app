/**
 * CustomAlert Kolay Mod: kapaliyken cikti degismez, aciksa baslik/mesaj/dugme buyur.
 */
import React from 'react';
import { render } from '@testing-library/react-native';

jest.mock('react-native', () => ({
  __esModule: true,
  View: 'View',
  Text: 'Text',
  Modal: 'Modal',
  TouchableOpacity: 'TouchableOpacity',
  ScrollView: 'ScrollView',
  StyleSheet: {
    create: <T,>(s: T): T => s,
    flatten: <T,>(s: T): T => s,
  },
}));

jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');

jest.mock('../../../contexts/ThemeContext', () => ({
  useTheme: () => ({
    colors: {
      primary: '#0D9488',
      card: '#FFFFFF',
      surface: '#F8FAFC',
      border: '#E2E8F0',
      text: '#0F172A',
      textSecondary: '#64748B',
      error: '#EF4444',
      primaryText: '#0F766E',
      successText: '#0A714F',
      warningText: '#8E5B06',
    },
    isDark: false,
  }),
}));

jest.mock('../../../contexts/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key }),
}));

jest.mock('../../../hooks/useSeniorMode', () => ({ useSeniorMode: jest.fn(() => false) }));

import { CustomAlert } from '../../../components/common/CustomAlert';
import { useSeniorMode } from '../../../hooks/useSeniorMode';

const mockUseSeniorMode = useSeniorMode as jest.Mock;

/** Stil dizisini (ic ice, false/null dahil) tek nesneye indirger. */
function flat(style: unknown): Record<string, number | undefined> {
  const items = (Array.isArray(style) ? style : [style]).flat(Infinity).filter(Boolean);
  return Object.assign({}, ...items);
}

function renderAlert() {
  return render(
    <CustomAlert
      visible
      title="Baslik"
      message="Mesaj metni"
      buttons={[{ text: 'Vazgec', style: 'cancel', onPress: jest.fn() }, { text: 'Tamam' }]}
      onClose={jest.fn()}
    />
  );
}

describe('CustomAlert - Kolay Mod', () => {
  afterEach(() => mockUseSeniorMode.mockReturnValue(false));

  it('kapaliyken yazi boyutlari ve dugme yuksekligi varsayilan (48)', () => {
    mockUseSeniorMode.mockReturnValue(false);
    const { getByText, UNSAFE_root } = renderAlert();

    const title = flat(getByText('Baslik').props.style);
    const message = flat(getByText('Mesaj metni').props.style);
    const buttonText = flat(getByText('Tamam').props.style);
    const buttons = UNSAFE_root.findAllByType('TouchableOpacity');
    expect(buttons).toHaveLength(2);
    const button = flat(buttons[1].props.style);

    expect(title.fontSize).toBe(20);
    expect(message.fontSize).toBe(15);
    expect(message.lineHeight).toBe(22);
    expect(buttonText.fontSize).toBe(16);
    expect(button.minHeight).toBe(48);
  });

  it('acikken baslik 24, mesaj 18/26, dugme yazisi 19, dugme minHeight 56', () => {
    mockUseSeniorMode.mockReturnValue(true);
    const { getByText, UNSAFE_root } = renderAlert();

    const title = flat(getByText('Baslik').props.style);
    const message = flat(getByText('Mesaj metni').props.style);
    const buttonText = flat(getByText('Tamam').props.style);
    const buttons = UNSAFE_root.findAllByType('TouchableOpacity');
    expect(buttons).toHaveLength(2);
    const button = flat(buttons[1].props.style);

    expect(title.fontSize).toBe(24);
    expect(message.fontSize).toBe(18);
    expect(message.lineHeight).toBe(26);
    expect(buttonText.fontSize).toBe(19);
    expect(button.minHeight).toBe(56);
  });
});
