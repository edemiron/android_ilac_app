/**
 * PricingOptionCard: büyük yazıda (font_scale 2.0) mutlak konumlu "EN POPÜLER" rozeti
 * plan başlığının üzerine biniyordu. Büyük yazıda rozet akışa alınır (başlığın
 * üstünde ayrı satır); normal yazıda köşede mutlak konum AYNEN kalır.
 */
import React from 'react';
import { render } from '@testing-library/react-native';

let mockFontScale = 1;

jest.mock('react-native', () => ({
  __esModule: true,
  View: 'View',
  Text: 'Text',
  StyleSheet: {
    create: <T,>(s: T): T => s,
    flatten: <T,>(s: T): T => s,
  },
  TouchableOpacity: (props: Record<string, unknown>) =>
    require('react').createElement('TouchableOpacity', { accessible: true, ...props }),
  useWindowDimensions: () => ({ width: 360, height: 800, scale: 3, fontScale: mockFontScale }),
}));

jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
// SelectionEye (ortak bileşen) tema bağlamını okur.
jest.mock('../../../contexts/ThemeContext', () => {
  const actual = jest.requireActual('../../../contexts/ThemeContext');
  return { ...actual, useTheme: () => ({ colors: actual.lightColors, isDark: false }) };
});

import { PricingOptionCard } from '../../../screens/PremiumScreen/components/PricingOptionCard';
import { createThemeMock } from '../../helpers/themeMock';

type Flat = Record<string, unknown>;
const flat = (style: unknown): Flat =>
  Object.assign({}, ...[style].flat(Infinity).filter(Boolean)) as Flat;

type Child = { props?: { style?: unknown } };

function badgeOf(r: ReturnType<typeof renderLifetime>) {
  return r.getByText('⭐ EN POPÜLER — TEK SEFERLİK');
}

function renderLifetime() {
  return render(
    <PricingOptionCard
      period="lifetime"
      isSelected
      onSelect={jest.fn()}
      price="₺499,99"
      colors={createThemeMock()}
      language="tr"
    />
  );
}

describe('PricingOptionCard rozeti - büyük yazı', () => {
  afterEach(() => {
    mockFontScale = 1;
  });

  it('normal yazıda rozet köşeye mutlak konumlu (görünüm değişmez)', () => {
    mockFontScale = 1;
    const r = renderLifetime();
    const badgeBox = flat(badgeOf(r).parent?.props.style);
    expect(badgeBox.position).toBe('absolute');
    expect(badgeBox.top).toBe(0);
    expect(badgeBox.right).toBe(0);
  });

  it('büyük yazıda (2.0) rozet akışta: mutlak konum yok, kart genişliğinde, altında boşluk', () => {
    mockFontScale = 2;
    const r = renderLifetime();
    const badgeBox = flat(badgeOf(r).parent?.props.style);
    expect(badgeBox.position).toBeUndefined();
    expect(badgeBox.alignSelf).toBe('stretch');
    expect(badgeBox.marginBottom).toBeGreaterThan(0);
    // Plan başlığı ve fiyat hâlâ okunur.
    expect(r.getByText('Ömür Boyu')).toBeTruthy();
    expect(r.getByText('₺499,99')).toBeTruthy();
  });

  it('rozet yazısına maxFontSizeMultiplier konur (her ölçekte)', () => {
    for (const scale of [1, 2]) {
      mockFontScale = scale;
      const r = renderLifetime();
      expect(badgeOf(r).props.maxFontSizeMultiplier).toBe(1.5);
    }
  });

  it('rozet ile içerik ayrı satır: rozet, içerik satırından önce gelir', () => {
    mockFontScale = 2;
    const r = renderLifetime();
    const card = r.getByRole('radio');
    const kids = (card.props.children as Child[]).flat().filter(Boolean);
    // [rozet, (yıllık rozet=false), içerik satırı]
    const badgeIdx = kids.findIndex(c => flat(c.props?.style).alignSelf === 'stretch');
    const rowIdx = kids.findIndex(c => flat(c.props?.style).flexDirection === 'row');
    expect(badgeIdx).toBeGreaterThanOrEqual(0);
    expect(rowIdx).toBeGreaterThan(badgeIdx);
  });
});
