/**
 * FilterChipRow — filtre cipleri ortak Chip ile cizilir, radio olarak okunur; sayi etikete
 * yazilir ("Tümü 9"), ekran okuyucu etiketi "Tümü, 9" kalir.
 */

import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';

// Bu depoda testler gercek RN yerine string host bilesenleriyle calisir.
jest.mock('react-native', () => ({
  __esModule: true,
  View: 'View',
  Text: 'Text',
  ScrollView: 'ScrollView',
  TouchableOpacity: 'TouchableOpacity',
  StyleSheet: {
    create: <T,>(s: T): T => s,
    flatten: (s: unknown) => s,
  },
}));
jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
jest.mock('../../../components/common/MotiPressable', () => {
  const ReactLocal = require('react');
  return {
    MotiPressable: (props: { children?: React.ReactNode; [k: string]: unknown }) =>
      ReactLocal.createElement('MotiPressable', props, props.children),
  };
});
jest.mock('../../../contexts/ThemeContext', () => ({
  useTheme: () => ({ colors: {}, isDark: false }),
}));

import { FilterChipRow } from '../../../screens/MedicinesScreen/components/FilterChipRow';

// Sahte MotiPressable hem sarmalayici hem host dugum uretir; yalniz host dugumleri sayilir.
const radiosOf = (r: ReturnType<typeof render>) =>
  r.UNSAFE_root.findAllByType('MotiPressable' as never);

const flat = (style: unknown): Record<string, unknown> =>
  Object.assign({}, ...[style].flat(Infinity).filter(Boolean));

describe('FilterChipRow', () => {
  const setup = (filterMode: 'all' | 'lowStock' = 'all') => {
    const onSelectFilter = jest.fn();
    const r = render(
      <FilterChipRow
        filterMode={filterMode}
        onSelectFilter={onSelectFilter}
        language="tr"
        counts={{ all: 9, active: 7, inactive: 2, lowStock: 3 }}
      />
    );
    return { r, onSelectFilter };
  };

  it('4 radio bulur ve grup radiogroup olarak isaretlenir', () => {
    const { r } = setup();
    expect(r.UNSAFE_queryAllByProps({ accessibilityRole: 'radiogroup' })).toHaveLength(1);
    expect(radiosOf(r)).toHaveLength(4);
  });

  it('secili cip checked=true, digerleri false; etiket sayaci icerir', () => {
    const { r } = setup('lowStock');
    const radios = radiosOf(r);
    const checked = radios.filter(
      (n: { props: { accessibilityState: { checked: boolean } } }) =>
        n.props.accessibilityState.checked
    );
    expect(checked).toHaveLength(1);
    expect(checked[0].props.accessibilityLabel).toBe('Stok az, 3');
    expect(radios[0].props.accessibilityLabel).toBe('Tümü, 9');
  });

  it('dokununca onSelectFilter(lowStock) cagrilir', () => {
    const { r, onSelectFilter } = setup();
    fireEvent.press(r.getByLabelText('Stok az, 3'));
    expect(onSelectFilter).toHaveBeenCalledWith('lowStock');
  });

  it('sayi gorunen etikete yazilir, simge ya da ayri rozet yoktur', () => {
    const { r } = setup();
    expect(r.getByText('Tümü 9')).toBeTruthy();
    expect(r.getByText('Stok az 3')).toBeTruthy();
    expect(r.UNSAFE_queryAllByType('MaterialCommunityIcons' as never)).toHaveLength(0);
  });

  it('dokunma kabi en az 48dp yuksekliktedir', () => {
    const { r } = setup();
    const radio = radiosOf(r)[0];
    expect(flat(radio.props.style).minHeight).toBeGreaterThanOrEqual(48);
  });
});
