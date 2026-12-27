/**
 * TtsVoiceSelectCard tests — ses seçimi ortak OptionRow listesi (radio, dolu göz).
 */

import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { TtsVoiceSelectCard } from '../../screens/TtsSettingsScreen/components/TtsVoiceSelectCard';
import { mockUseTheme } from '../helpers/themeMock';

jest.mock('react-native', () => ({
  StyleSheet: {
    create: <T,>(styles: T): T => styles,
    flatten: <T,>(styles: T): T => styles,
  },
  View: 'View',
  Text: 'Text',
  TouchableOpacity: 'TouchableOpacity',
  ScrollView: 'ScrollView',
}));

jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');

jest.mock('../../contexts/ThemeContext', () => {
  const actual = jest.requireActual('../../contexts/ThemeContext');
  return { ...actual, useTheme: () => mockUseTheme() };
});

describe('TtsVoiceSelectCard', () => {
  const mockVoices = [
    { id: 'tr-tr-x-dfg-local', name: 'tr-tr-x-dfg-local', language: 'tr-TR' },
    { id: 'tr-tr-x-efg-network', name: 'tr-tr-x-efg-network', language: 'tr-TR' },
    { id: 'en-us-x-sfg-local', name: 'en-us-x-sfg-local', language: 'en-US' },
  ];

  const setup = (props: Partial<React.ComponentProps<typeof TtsVoiceSelectCard>> = {}) => {
    const onSelectVoice = jest.fn();
    const utils = render(
      <TtsVoiceSelectCard
        voices={mockVoices}
        selectedVoiceId={undefined}
        onSelectVoice={onSelectVoice}
        language="tr"
        {...props}
      />
    );
    return { ...utils, onSelectVoice };
  };

  it('Sistem varsayılanı seçiliyken radio grubunda tek checked öğe olur', () => {
    const { UNSAFE_queryAllByProps } = setup();
    expect(UNSAFE_queryAllByProps({ accessibilityRole: 'radiogroup' })).toHaveLength(1);
    const radios = UNSAFE_queryAllByProps({ accessibilityRole: 'radio' });
    // Sistem varsayılanı + yalnız Türkçe 2 ses (İngilizce ses süzülür)
    expect(radios).toHaveLength(3);
    const checked = radios.filter(n => n.props.accessibilityState.checked);
    expect(checked).toHaveLength(1);
    expect(checked[0].props.accessibilityLabel).toContain('Sistem varsayılanı');
  });

  it('Sistem varsayılanına basınca onSelectVoice(undefined) çağrılır', () => {
    const { getByLabelText, onSelectVoice } = setup({ selectedVoiceId: 'tr-tr-x-dfg-local' });
    fireEvent.press(getByLabelText(/Sistem varsayılanı/));
    expect(onSelectVoice).toHaveBeenCalledWith(undefined);
  });

  it('Bir sese basınca ses kimliğiyle çağrılır ve o satır checked olur', () => {
    const { getByLabelText, onSelectVoice, rerender } = setup();
    fireEvent.press(getByLabelText(/Türkçe ses 1/));
    expect(onSelectVoice).toHaveBeenCalledWith('tr-tr-x-dfg-local');

    rerender(
      <TtsVoiceSelectCard
        voices={mockVoices}
        selectedVoiceId="tr-tr-x-dfg-local"
        onSelectVoice={onSelectVoice}
        language="tr"
      />
    );
    expect(getByLabelText(/Türkçe ses 1/).props.accessibilityState.checked).toBe(true);
  });

  it('İngilizce modda İngilizce sesleri listeler', () => {
    const { getByLabelText } = setup({ selectedVoiceId: 'en-us-x-sfg-local', language: 'en' });
    expect(getByLabelText(/Voice 1 \(offline\)/).props.accessibilityState.checked).toBe(true);
  });

  it('Boş ses listesinde yalnız Sistem varsayılanı kalır', () => {
    const { UNSAFE_queryAllByProps } = setup({ voices: [] });
    expect(UNSAFE_queryAllByProps({ accessibilityRole: 'radio' })).toHaveLength(1);
  });
});
