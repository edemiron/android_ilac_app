/**
 * ClinicalSearchBar — TextInput erisilebilir ad tasir, 48dp hedef; temizle onChangeText('') cagirir.
 */

import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';

jest.mock('react-native', () => ({
  __esModule: true,
  View: 'View',
  Text: 'Text',
  TouchableOpacity: 'TouchableOpacity',
  TextInput: 'TextInput',
  StyleSheet: {
    create: <T,>(s: T): T => s,
    flatten: (s: unknown) => s,
    hairlineWidth: 1,
  },
}));
jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
jest.mock('../../../contexts/ThemeContext', () => ({
  useTheme: () => ({
    colors: {
      surfaceContainer: '#F1F5F9',
      border: '#E2E8F0',
      textSecondary: '#475569',
      placeholder: '#64748B',
      text: '#0F172A',
    },
    isDark: false,
  }),
}));

import { ClinicalSearchBar } from '../../../components/common/ClinicalSearchBar';

const flat = (style: unknown): Record<string, unknown> =>
  Object.assign({}, ...[style].flat(Infinity).filter(Boolean));

describe('ClinicalSearchBar erisilebilirlik', () => {
  it('TextInput placeholder etiketiyle bulunur ve 48dp yuksekliktedir', () => {
    const r = render(
      <ClinicalSearchBar value="" onChangeText={jest.fn()} placeholder="İlaç ara..." />
    );
    const input = r.getByLabelText('İlaç ara...');
    expect(flat(input.props.style).minHeight).toBeGreaterThanOrEqual(48);
  });

  it('temizle dugmesi onChangeText("") cagirir ve hitSlop ile 48dp hedefe ulasir', () => {
    const onChangeText = jest.fn();
    const r = render(<ClinicalSearchBar value="aspirin" onChangeText={onChangeText} />);
    const clear = r.getByLabelText('Aramayı temizle');
    fireEvent.press(clear);
    expect(onChangeText).toHaveBeenCalledWith('');
    const slop = clear.props.hitSlop;
    expect(18 + slop.left + slop.right).toBeGreaterThanOrEqual(48);
    expect(18 + slop.top + slop.bottom).toBeGreaterThanOrEqual(48);
  });
});
