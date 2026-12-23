/**
 * FilterChipRow — filtre cipleri radio olarak okunur; dokunma kabi >=48dp,
 * gorsel kapsul ic View'dedir.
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
jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'MaterialCommunityIcons');

import { FilterChipRow } from '../../../screens/MedicinesScreen/components/FilterChipRow';
import type { ThemeColors } from '../../../contexts/ThemeContext';

const colors = {
  primary: '#0D9488',
  text: '#0F172A',
  textMuted: '#64748B',
  border: '#E2E8F0',
  success: '#10B981',
  error: '#EF4444',
} as unknown as ThemeColors;

const flat = (style: unknown): Record<string, unknown> =>
  Object.assign({}, ...[style].flat(Infinity).filter(Boolean));

describe('FilterChipRow', () => {
  const setup = (filterMode: 'all' | 'lowStock' = 'all') => {
    const onSelectFilter = jest.fn();
    const r = render(
      <FilterChipRow
        filterMode={filterMode}
        onSelectFilter={onSelectFilter}
        colors={colors}
        language="tr"
        counts={{ all: 9, active: 7, inactive: 2, lowStock: 3 }}
      />
    );
    return { r, onSelectFilter };
  };

  it('4 radio bulur ve grup radiogroup olarak isaretlenir', () => {
    const { r } = setup();
    expect(r.UNSAFE_queryAllByProps({ accessibilityRole: 'radiogroup' })).toHaveLength(1);
    expect(r.UNSAFE_queryAllByProps({ accessibilityRole: 'radio' })).toHaveLength(4);
  });

  it('secili cip checked=true, digerleri false; etiket sayaci icerir', () => {
    const { r } = setup('lowStock');
    const radios = r.UNSAFE_queryAllByProps({ accessibilityRole: 'radio' });
    const checked = radios.filter(n => n.props.accessibilityState.checked);
    expect(checked).toHaveLength(1);
    expect(checked[0].props.accessibilityLabel).toBe('Stok Az, 3');
    expect(radios[0].props.accessibilityLabel).toBe('Tümü, 9');
  });

  it('dokununca onSelectFilter(lowStock) cagrilir', () => {
    const { r, onSelectFilter } = setup();
    fireEvent.press(r.getByLabelText('Stok Az, 3'));
    expect(onSelectFilter).toHaveBeenCalledWith('lowStock');
  });

  it('dokunma kabi en az 48dp yuksekliktedir', () => {
    const { r } = setup();
    const radio = r.UNSAFE_queryAllByProps({ accessibilityRole: 'radio' })[0];
    expect(flat(radio.props.style).minHeight).toBeGreaterThanOrEqual(48);
  });
});
