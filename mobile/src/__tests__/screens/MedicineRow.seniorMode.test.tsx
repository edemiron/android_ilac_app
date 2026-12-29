/**
 * Ilac listesi satiri Kolay Mod (P1-10 ikinci adim).
 *
 * "KAPALI" bloklari KARAKTERIZASYON testidir: Kolay Mod eklenmeden once
 * bugunku stil degerleriyle yazildi ve degistirilmeden yesil kalmak
 * ZORUNDA. Bir "kapali" testi duzenlenmek zorunda kaliyorsa bu bir
 * regresyondur; duzeltilecek olan kod, test degil.
 */
import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';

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

import { MedicineRow } from '../../screens/MedicinesScreen/components/MedicineRow';
import { useSeniorMode } from '../../hooks/useSeniorMode';
import { SENIOR_MIN_FONT_SIZE, SENIOR_TOUCH_TARGET } from '../../theme/a11y';
import type { Medicine } from '../../types';
import type { ThemeColors } from '../../contexts/ThemeContext';

const mockUseSeniorMode = useSeniorMode as jest.Mock;

type Flat = Record<string, unknown> & {
  minHeight?: number;
  width?: number;
  height?: number;
  fontSize?: number;
  lineHeight?: number;
  color?: string;
};

/** Stil dizisini (ic ice, false/null dahil) tek nesneye indirger. */
function flat(style: unknown): Flat {
  const items = (Array.isArray(style) ? style : [style]).flat(Infinity).filter(Boolean);
  return Object.assign({}, ...items) as Flat;
}

const colors = {
  primary: '#0D9488',
  card: '#FFFFFF',
  text: '#0F172A',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
  border: '#E2E8F0',
  textOnPrimary: '#FFFFFF',
} as unknown as ThemeColors;

const baseMedicine = {
  id: 'm1',
  name: 'Aspirin',
  dosage: '500mg',
  frequency: 2,
  isActive: true,
  color: '#0D9488',
  stockEnabled: false,
} as unknown as Medicine;

function renderRow(overrides: Partial<Medicine> = {}) {
  const onPress = jest.fn();
  const onShowActionMenu = jest.fn();
  const medicine = { ...baseMedicine, ...overrides } as Medicine;
  const utils = render(
    <MedicineRow
      medicine={medicine}
      times={['08:00', '20:00']}
      onPress={onPress}
      onToggleActive={jest.fn()}
      onDelete={jest.fn()}
      onShowActionMenu={onShowActionMenu}
      colors={colors}
      isDark={false}
      t={(k: string) => k}
      language="tr"
    />
  );
  const touchables = utils.UNSAFE_root.findAllByType('TouchableOpacity' as never);
  const title = utils.getByText('Aspirin');
  // Doz satiri ic ice metin ('500mg', ' • ', 'medicines_times_per_day'); icerigine gore bulunur.
  const dosage = utils.UNSAFE_root.findAllByType('Text' as never).find(
    (n: { props: { children?: unknown } }) => JSON.stringify(n.props.children).includes('500mg')
  );
  return {
    ...utils,
    onPress,
    onShowActionMenu,
    medicine,
    main: touchables[0],
    more: touchables[1],
    title,
    dosage: dosage as NonNullable<typeof dosage>,
  };
}

describe('MedicineRow - Kolay Mod KAPALI (karakterizasyon)', () => {
  beforeEach(() => mockUseSeniorMode.mockReturnValue(false));

  it('ana dokunma alani tek nesne ve bugunku literal', () => {
    const { main } = renderRow();
    expect(main.props.style).toEqual({ flex: 1, flexDirection: 'row', alignItems: 'center' });
    expect(Array.isArray(main.props.style)).toBe(false);
  });

  it('uc nokta dugmesi 48x48 (dokunma hedefi tabani) ve literal', () => {
    const { more } = renderRow();
    expect(more.props.style).toEqual({
      width: 48,
      height: 48,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 4,
      marginLeft: 4,
    });
    expect(Array.isArray(more.props.style)).toBe(false);
  });

  it('baslik stili bugunku dizi bicimini korur, numberOfLines 2', () => {
    const { title } = renderRow();
    expect(title.props.style).toEqual([
      { fontSize: 16, fontWeight: '700', letterSpacing: -0.2, flexShrink: 1, lineHeight: 21 },
      { color: '#0F172A' },
      false,
    ]);
    expect(title.props.numberOfLines).toBe(2);
  });

  it('duraklatilmis ilacta baslik rengi textSecondary', () => {
    const { title } = renderRow({ isActive: false });
    expect(title.props.style).toEqual([
      { fontSize: 16, fontWeight: '700', letterSpacing: -0.2, flexShrink: 1, lineHeight: 21 },
      { color: '#0F172A' },
      { color: '#64748B' },
    ]);
  });

  it('doz satiri stili bugunku dizi bicimini korur', () => {
    const { dosage } = renderRow();
    expect(dosage.props.style).toEqual([
      { fontSize: 14, fontWeight: '500', marginBottom: 6 },
      { color: '#64748B' },
    ]);
  });

  it('davranis prop lari ve basma olaylari', () => {
    const { main, more, onPress, onShowActionMenu, medicine } = renderRow();
    expect(more.props.hitSlop).toEqual({ top: 14, bottom: 14, left: 14, right: 14 });
    expect(more.props.accessibilityLabel).toBe('Aspirin seçenekleri');
    expect(more.props.accessibilityRole).toBe('button');
    expect(main.props.activeOpacity).toBe(0.75);
    fireEvent.press(main);
    fireEvent.press(more);
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onShowActionMenu).toHaveBeenCalledWith(medicine);
  });
});

describe('MedicineRow - Kolay Mod ACIK', () => {
  beforeEach(() => mockUseSeniorMode.mockReturnValue(true));
  afterEach(() => mockUseSeniorMode.mockReturnValue(false));

  it('ana dokunma alani en az SENIOR_TOUCH_TARGET yuksekliginde, flex/row korunur', () => {
    const { main } = renderRow();
    const s = flat(main.props.style);
    expect(s.minHeight).toBeGreaterThanOrEqual(SENIOR_TOUCH_TARGET);
    expect(s).toMatchObject({ flex: 1, flexDirection: 'row', alignItems: 'center' });
  });

  it('uc nokta dugmesi en az 56x56', () => {
    const { more } = renderRow();
    const s = flat(more.props.style);
    expect(s.width).toBeGreaterThanOrEqual(SENIOR_TOUCH_TARGET);
    expect(s.height).toBeGreaterThanOrEqual(SENIOR_TOUCH_TARGET);
    expect(s).toMatchObject({ alignItems: 'center', justifyContent: 'center' });
  });

  it('baslik 19 / satir yuksekligi 25, numberOfLines 2 korunur', () => {
    const { title } = renderRow();
    const s = flat(title.props.style);
    expect(s.fontSize).toBe(19);
    expect(s.fontSize).toBeGreaterThanOrEqual(SENIOR_MIN_FONT_SIZE);
    expect(s.lineHeight).toBe(25);
    expect(s.lineHeight as number).toBeGreaterThanOrEqual(s.fontSize as number);
    expect(s.color).toBe('#0F172A');
    expect(title.props.numberOfLines).toBe(2);
  });

  it('doz satiri 17', () => {
    const { dosage } = renderRow();
    const s = flat(dosage.props.style);
    expect(s.fontSize).toBe(17);
    expect(s.fontSize).toBeGreaterThanOrEqual(SENIOR_MIN_FONT_SIZE);
    expect(s.color).toBe('#64748B');
  });

  it('duraklatilmis ilacta baslik rengi textSecondary kalir', () => {
    const { title } = renderRow({ isActive: false });
    expect(flat(title.props.style).color).toBe('#64748B');
  });

  it('davranis prop lari ve basma olaylari kapali modla ayni', () => {
    const { main, more, onPress, onShowActionMenu, medicine } = renderRow();
    expect(more.props.hitSlop).toEqual({ top: 14, bottom: 14, left: 14, right: 14 });
    expect(more.props.accessibilityLabel).toBe('Aspirin seçenekleri');
    expect(main.props.activeOpacity).toBe(0.75);
    fireEvent.press(main);
    fireEvent.press(more);
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onShowActionMenu).toHaveBeenCalledWith(medicine);
  });
});

it('stok rozeti yarım dozdan kalan stoku virgülle yazar', () => {
  const { getByText } = renderRow({ stockEnabled: true, stockCount: 20.5, stockThreshold: 5 });
  expect(getByText('20,5 kaldı')).toBeTruthy();
});
