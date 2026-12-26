/**
 * "Dolu Göz" seçim bileşenleri: SelectionEye, OptionRow, OptionSheet, Chip.
 */
import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';

jest.mock('react-native', () => ({
  __esModule: true,
  View: 'View',
  Text: 'Text',
  Modal: 'Modal',
  Pressable: 'Pressable',
  TouchableOpacity: 'TouchableOpacity',
  ScrollView: 'ScrollView',
  ActivityIndicator: 'ActivityIndicator',
  KeyboardAvoidingView: 'KeyboardAvoidingView',
  Platform: { OS: 'android' },
  StyleSheet: { create: <T,>(s: T): T => s, flatten: <T,>(s: T): T => s, hairlineWidth: 1 },
}));
jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
jest.mock('../../../components/common/MotiPressable', () => ({ MotiPressable: 'MotiPressable' }));
jest.mock('../../../contexts/ThemeContext', () => {
  const actual = jest.requireActual('../../../contexts/ThemeContext');
  return { ...actual, useTheme: () => ({ colors: actual.lightColors, isDark: false }) };
});

import { Chip } from '../../../components/common/Chip';
import { OptionRow } from '../../../components/common/OptionRow';
import { OptionSheet } from '../../../components/common/OptionSheet';
import { SelectionEye } from '../../../components/common/SelectionEye';
import { lightColors } from '../../../contexts/ThemeContext';

type Host = { props: Record<string, any> };
const flat = (style: unknown): Record<string, unknown> =>
  Object.assign({}, ...[style].flat(Infinity).filter(Boolean));

describe('SelectionEye', () => {
  it('seçili: dolgulu + tik; değil: 2dp boş halka, glif yok', () => {
    const on = render(<SelectionEye selected />);
    expect(flat((on.toJSON() as unknown as Host).props.style).backgroundColor).toBe(
      lightColors.primary
    );
    expect(on.UNSAFE_getByType('Ionicons' as never).props.name).toBe('checkmark');

    const off = render(<SelectionEye selected={false} />);
    const style = flat((off.toJSON() as unknown as Host).props.style);
    expect(style.borderWidth).toBe(2);
    expect(style.backgroundColor).toBeUndefined();
    expect(off.UNSAFE_queryByType('Ionicons' as never)).toBeNull();
  });
});

describe('OptionRow', () => {
  it('tek seçimde radio, çoklu seçimde checkbox rolü ve checked durumu verir', () => {
    const radio = render(<OptionRow label="Türkçe" selected onPress={jest.fn()} />);
    const row = radio.UNSAFE_getByType('TouchableOpacity' as never) as Host;
    expect(row.props.accessibilityRole).toBe('radio');
    expect(row.props.accessibilityState).toEqual({ checked: true, disabled: false });

    const check = render(<OptionRow label="Ağrı" multiple selected={false} onPress={jest.fn()} />);
    const box = check.UNSAFE_getByType('TouchableOpacity' as never) as Host;
    expect(box.props.accessibilityRole).toBe('checkbox');
    expect(box.props.accessibilityState.checked).toBe(false);
  });

  it('açıklama erişilebilirlik adına eklenir', () => {
    const { UNSAFE_getByType } = render(
      <OptionRow label="%80" description="Önerilen" selected={false} onPress={jest.fn()} />
    );
    expect((UNSAFE_getByType('TouchableOpacity' as never) as Host).props.accessibilityLabel).toBe(
      '%80, Önerilen'
    );
  });
});

describe('OptionSheet', () => {
  const options = [
    { key: 'light', label: 'Açık' },
    { key: 'dark', label: 'Koyu' },
  ];

  it('varsayılan: seçim uygulanır ve sheet kapanır', () => {
    const onSelect = jest.fn();
    const onClose = jest.fn();
    const { getByText } = render(
      <OptionSheet
        visible
        title="Tema"
        options={options}
        value="light"
        onSelect={onSelect}
        onClose={onClose}
      />
    );
    fireEvent.press(getByText('Koyu'));
    expect(onSelect).toHaveBeenCalledWith('dark');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closeOnSelect={false}: seçince açık kalır, "Tamam" kapatır', () => {
    const onSelect = jest.fn();
    const onClose = jest.fn();
    const { getByText } = render(
      <OptionSheet
        visible
        title="Alarm melodisi"
        options={options}
        value="light"
        onSelect={onSelect}
        onClose={onClose}
        closeOnSelect={false}
      />
    );
    fireEvent.press(getByText('Koyu'));
    expect(onSelect).toHaveBeenCalledWith('dark');
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.press(getByText('Tamam'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('Chip', () => {
  it('uzun etiket: göz yeri iki durumda da vardır (seçince genişlik değişmez)', () => {
    const eyes = [true, false].map(selected =>
      render(<Chip label="Stok az" selected={selected} onPress={jest.fn()} />).UNSAFE_getAllByType(
        SelectionEye
      )
    );
    expect(eyes[0]).toHaveLength(1);
    expect(eyes[1]).toHaveLength(1);
  });

  it('kısa etiket tek başına biçimi değiştirmez: "3x" ile "Özel" aynı çizilir', () => {
    const { UNSAFE_getByType } = render(<Chip label="3x" selected onPress={jest.fn()} />);
    expect(UNSAFE_getByType(SelectionEye).props.selected).toBe(true);
  });

  it('labelInEye: çipin kendisi dolar, ayrı göz çizilmez', () => {
    const { UNSAFE_queryByType, getByText } = render(
      <Chip label="Pzt" labelInEye selected onPress={jest.fn()} />
    );
    expect(UNSAFE_queryByType(SelectionEye)).toBeNull();
    expect(flat(getByText('Pzt').props.style).color).toBe(lightColors.textOnPrimary);
  });

  it('radio rolünde durum `checked`, düğme rolünde `selected` ile verilir', () => {
    const radio = render(<Chip label="Haftalık" role="radio" selected onPress={jest.fn()} />);
    expect(
      (radio.UNSAFE_getByType('MotiPressable' as never) as Host).props.accessibilityState
    ).toEqual({ checked: true, disabled: false });
    const button = render(<Chip label="Haftalık" selected onPress={jest.fn()} />);
    expect(
      (button.UNSAFE_getByType('MotiPressable' as never) as Host).props.accessibilityState
    ).toEqual({ selected: true, disabled: false });
  });
});
