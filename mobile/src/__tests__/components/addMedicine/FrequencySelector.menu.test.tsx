/**
 * FrequencySelector — "Dolu Göz" menü dili: sıklık çipleri radio, özel sıklık ModalSheet'te.
 * Doğrulama ve kayıt davranışı eskisiyle birebir.
 */
import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';

jest.mock('react-native', () => ({
  __esModule: true,
  View: 'View',
  Text: 'Text',
  TextInput: 'TextInput',
  TouchableOpacity: 'TouchableOpacity',
  Pressable: 'Pressable',
  ScrollView: 'ScrollView',
  KeyboardAvoidingView: 'KeyboardAvoidingView',
  Modal: ({ children, visible }: { children?: React.ReactNode; visible?: boolean }) =>
    visible ? children : null,
  Keyboard: { addListener: jest.fn(() => ({ remove: jest.fn() })), dismiss: jest.fn() },
  Platform: { OS: 'android' },
  StyleSheet: { create: <T,>(s: T): T => s, flatten: <T,>(s: T): T => s, hairlineWidth: 1 },
}));

jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');

jest.mock('../../../contexts/ThemeContext', () => ({
  useTheme: () => ({
    colors: new Proxy({}, { get: () => '#000000' }),
    isDark: false,
  }),
}));

jest.mock('../../../contexts/LanguageContext', () => ({
  useLanguage: () => ({ language: 'tr', t: (key: string) => key }),
}));

jest.mock('../../../components/common/MotiPressable', () => {
  const ReactLocal = require('react');
  return {
    MotiPressable: (props: { children?: React.ReactNode; [k: string]: unknown }) =>
      ReactLocal.createElement('MotiPressable', props, props.children),
  };
});

import { FrequencySelector } from '../../../components/addMedicine/FrequencySelector';
import type { ThemeColors } from '../../../contexts/ThemeContext';

const colors = new Proxy({}, { get: () => '#000000' }) as unknown as ThemeColors;

function setup(value = 2) {
  const onSelect = jest.fn();
  const onAutoTimes = jest.fn();
  const utils = render(
    <FrequencySelector
      value={value}
      onSelect={onSelect}
      onAutoTimes={onAutoTimes}
      label="Günde kaç kez"
      colors={colors}
    />
  );
  return { ...utils, onSelect, onAutoTimes };
}

describe('FrequencySelector (menü dili)', () => {
  it('sıklık çipleri radio; yalnız geçerli değer checked', () => {
    const { getByTestId } = setup(2);
    for (let f = 1; f <= 6; f++) {
      const chip = getByTestId(`frequency-button-${f}`);
      expect(chip.props.accessibilityRole).toBe('radio');
      expect(chip.props.accessibilityState.checked).toBe(f === 2);
    }
    expect(getByTestId('frequency-button-custom').props.accessibilityState.checked).toBe(false);
  });

  it('çipe dokunmak değeri ve otomatik saatleri bildirir', () => {
    const { getByTestId, onSelect, onAutoTimes } = setup(2);
    fireEvent.press(getByTestId('frequency-button-3'));
    expect(onSelect).toHaveBeenCalledWith(3);
    expect(onAutoTimes).toHaveBeenCalledWith(['08:00', '14:30', '21:00']);
  });

  it('6x üstü değer "Özel" çipini seçili gösterir ve etiketi değerdir', () => {
    const { getByTestId } = setup(8);
    const custom = getByTestId('frequency-button-custom');
    expect(custom.props.accessibilityState.checked).toBe(true);
    expect(custom.props.accessibilityLabel).toBe('8x');
  });

  it('özel sıklık: sayfa açılır, geçerli değer onaylanır', () => {
    const { getByTestId, queryByTestId, onSelect, onAutoTimes } = setup(2);
    expect(queryByTestId('custom-frequency-input')).toBeNull();

    fireEvent.press(getByTestId('frequency-button-custom'));
    fireEvent.changeText(getByTestId('custom-frequency-input'), '12');
    fireEvent.press(getByTestId('custom-frequency-confirm'));

    expect(onSelect).toHaveBeenCalledWith(12);
    expect(onAutoTimes).toHaveBeenCalledTimes(1);
    expect(queryByTestId('custom-frequency-input')).toBeNull();
  });

  it('özel sıklık: aralık dışı değer hata gösterir, kaydetmez', () => {
    const { getByTestId, onSelect } = setup(2);
    fireEvent.press(getByTestId('frequency-button-custom'));
    fireEvent.changeText(getByTestId('custom-frequency-input'), '99');
    fireEvent.press(getByTestId('custom-frequency-confirm'));

    expect(onSelect).not.toHaveBeenCalled();
    expect(getByTestId('custom-frequency-error')).toBeTruthy();
  });

  it('özel sıklık: vazgeç sayfayı kapatır, değer değişmez', () => {
    const { getByTestId, queryByTestId, onSelect } = setup(2);
    fireEvent.press(getByTestId('frequency-button-custom'));
    fireEvent.press(getByTestId('custom-frequency-cancel'));

    expect(onSelect).not.toHaveBeenCalled();
    expect(queryByTestId('custom-frequency-input')).toBeNull();
  });
});
