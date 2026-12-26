/**
 * Ilac satiri coklu secim: satir basinda dolu/bos goz, checkbox rolu ve secili durumu.
 * Secili satir yalniz zemin rengi alir (kenarlik kalinlasmaz).
 */
import React from 'react';
import { render } from '@testing-library/react-native';

jest.mock('react-native', () => ({
  __esModule: true,
  View: 'View',
  Text: 'Text',
  Image: 'Image',
  TouchableOpacity: 'TouchableOpacity',
  StyleSheet: {
    create: <T,>(s: T): T => s,
    flatten: <T,>(s: T): T => s,
  },
}));

jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'MaterialCommunityIcons');
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'LinearGradient' }));
jest.mock('../../components/common/Pill', () => ({ Pill: 'Pill' }));
jest.mock('../../hooks/useSeniorMode', () => ({ useSeniorMode: jest.fn(() => false) }));
jest.mock('../../contexts/ThemeContext', () => ({
  useTheme: () => ({ colors: {}, isDark: false }),
}));

import { MedicineRow } from '../../screens/MedicinesScreen/components/MedicineRow';
import type { Medicine } from '../../types';
import type { ThemeColors } from '../../contexts/ThemeContext';

const colors = {
  primary: '#0D9488',
  primaryLight: '#CCFBF1',
  card: '#FFFFFF',
  text: '#0F172A',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
  tabBarBorder: '#E2E8F0',
  textOnPrimary: '#FFFFFF',
} as unknown as ThemeColors;

const medicine = {
  id: 'm1',
  name: 'Aspirin',
  dosage: '500mg',
  frequency: 2,
  isActive: true,
  color: '#0D9488',
  stockEnabled: false,
} as unknown as Medicine;

const flat = (style: unknown): Record<string, unknown> =>
  Object.assign({}, ...[style].flat(Infinity).filter(Boolean));

function renderRow(props: {
  isSelectionMode?: boolean;
  isSelected?: boolean;
  medicine?: Medicine;
  language?: 'tr' | 'en';
}) {
  const utils = render(
    <MedicineRow
      medicine={medicine}
      times={['08:00']}
      onPress={jest.fn()}
      onToggleActive={jest.fn()}
      onDelete={jest.fn()}
      onShowActionMenu={jest.fn()}
      colors={colors}
      isDark={false}
      t={(k: string) => k}
      language="tr"
      onSelect={jest.fn()}
      {...props}
    />
  );
  const touchables = utils.UNSAFE_root.findAllByType('TouchableOpacity' as never);
  return { ...utils, main: touchables[0], more: touchables[1] };
}

describe('MedicineRow - coklu secim', () => {
  it('secim modu disinda goz cizilmez ve ana alan button rolundedir', () => {
    const { main, UNSAFE_root } = renderRow({});
    expect(main.props.accessibilityRole).toBe('button');
    expect(main.props.accessibilityState).toBeUndefined();
    // Goz yalniz secim modunda cizilir: Ionicons "checkmark" ya da bos halka yoktur.
    expect(UNSAFE_root.findAllByProps({ name: 'checkmark' })).toHaveLength(0);
  });

  it('secim modunda ana alan checkbox rolu ve checked durumu tasir', () => {
    const unchecked = renderRow({ isSelectionMode: true, isSelected: false });
    expect(unchecked.main.props.accessibilityRole).toBe('checkbox');
    expect(unchecked.main.props.accessibilityState).toEqual({ checked: false });

    const checked = renderRow({ isSelectionMode: true, isSelected: true });
    expect(checked.main.props.accessibilityState).toEqual({ checked: true });
    // Secili goz tik tasir.
    expect(checked.UNSAFE_root.findAllByProps({ name: 'checkmark' }).length).toBeGreaterThan(0);
  });

  it('secili satir yalniz zemin rengi alir, kenarlik kalinlasmaz', () => {
    const { toJSON } = renderRow({ isSelectionMode: true, isSelected: true });
    const card = (toJSON() as { props: { style: unknown } }).props;
    const style = flat(card.style);
    expect(style.backgroundColor).toBe('#CCFBF1');
    expect(style.borderWidth).toBe(1);
  });
});

describe('MedicineRow - duraklatilmis ilac', () => {
  const paused = { ...medicine, isActive: false } as Medicine;
  type Node = { type: unknown; props: { style?: unknown } };
  const opacities = (root: { findAll: (f: (n: Node) => boolean) => Node[] }): unknown[] =>
    root
      .findAll(n => typeof n.type === 'string' && n.props.style !== undefined)
      .map(n => flat(n.props.style).opacity)
      .filter(o => o !== undefined && o !== 1);

  it('kart soluklasmaz: yalniz renk seridi ve avatar soluk, yazi tam okunur', () => {
    const { toJSON, UNSAFE_root, getByText } = renderRow({ medicine: paused });
    const card = (toJSON() as { props: { style: unknown } }).props;
    expect(flat(card.style).opacity).toBeUndefined();
    expect(opacities(UNSAFE_root)).toEqual([0.65, 0.65]);
    // Koyu temada secili zemin ustunde de AA: textMuted 4,40:1 kaliyordu.
    expect(flat(getByText('Aspirin').props.style).color).toBe(colors.textSecondary);
    // Ad, soluk bir kabin icinde degil.
    for (let n = getByText('Aspirin').parent; n; n = n.parent) {
      expect(flat(n.props.style).opacity).toBeUndefined();
    }
  });

  it('etkin ilacta hicbir parca soluk degil', () => {
    expect(opacities(renderRow({}).UNSAFE_root)).toEqual([]);
  });
});

describe('MedicineRow - secenekler dugmesi', () => {
  it('etiketi ilacin adini soyler', () => {
    expect(renderRow({}).more.props.accessibilityLabel).toBe('Aspirin seçenekleri');
    expect(renderRow({ language: 'en' }).more.props.accessibilityLabel).toBe('Aspirin options');
  });
});
