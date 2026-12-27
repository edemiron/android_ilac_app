/**
 * ScreenHeader — geri dugmesi 48x48 seffaf dokunma kabi (gorsel 40x40 koseli kutu ic View'de).
 */

import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';

jest.mock('react-native', () => ({
  __esModule: true,
  View: 'View',
  Text: 'Text',
  TouchableOpacity: 'TouchableOpacity',
  StyleSheet: {
    create: <T,>(s: T): T => s,
    flatten: (s: unknown) => s,
    hairlineWidth: 1,
  },
}));
jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
jest.mock('../../../contexts/ThemeContext', () => {
  const actual = jest.requireActual('../../../contexts/ThemeContext');
  return { ...actual, useTheme: () => ({ colors: actual.lightColors, isDark: false }) };
});
// Kolay Mod kancasi: ScreenHeader -> ThemedText zinciri store'u bu react-native mock'unda yuklemesin
jest.mock('../../../hooks/useSeniorMode', () => ({ useSeniorMode: jest.fn(() => false) }));

import { ScreenHeader } from '../../../components/common/ScreenHeader';

const flat = (style: unknown): Record<string, unknown> =>
  Object.assign({}, ...[style].flat(Infinity).filter(Boolean));

describe('ScreenHeader geri dugmesi', () => {
  it('showBack ile "Geri" button bulunur, 48x48 olur ve dokununca onBack cagrilir', () => {
    const onBack = jest.fn();
    const r = render(<ScreenHeader title="Ayarlar" showBack onBack={onBack} />);
    const back = r.getByLabelText('Geri');
    expect(back.props.accessibilityRole).toBe('button');
    const style = flat(back.props.style);
    expect(style.width).toBe(48);
    expect(style.height).toBe(48);
    expect(back.props.hitSlop).toBeUndefined();
    fireEvent.press(back);
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('baslik ve alt baslik 2 satira izin verir (buyuk yazida kesilmez)', () => {
    const r = render(<ScreenHeader title="Saglik & Tedavi Karnesi" subtitle="Uzun alt baslik" />);
    expect(r.getByText('Saglik & Tedavi Karnesi').props.numberOfLines).toBe(2);
    expect(r.getByText('Uzun alt baslik').props.numberOfLines).toBe(2);
  });

  it('baslik kabinda sabit height yok (minHeight ile buyuyebilir)', () => {
    const r = render(<ScreenHeader title="Ayarlar" />);
    const root = r.UNSAFE_root.findAllByType('View')[0];
    const style = flat(root.props.style);
    expect(style.minHeight).toBe(56);
    expect(style.height).toBeUndefined();
  });

  it('showBack yoksa geri dugmesi cizilmez', () => {
    const r = render(<ScreenHeader title="Ayarlar" />);
    expect(r.queryByLabelText('Geri')).toBeNull();
  });
});

describe('ScreenHeader büyük yazı yerleşimi', () => {
  const findByStyle = (
    r: ReturnType<typeof render>,
    pick: (s: Record<string, unknown>) => boolean
  ) =>
    r.UNSAFE_root.findAllByType('View').find((v: { props: { style?: unknown } }) =>
      pick(flat(v.props.style))
    );

  it('sol satır üste hizalı: çok satırlı başlıkta geri düğmesi alta kaymaz', () => {
    const r = render(<ScreenHeader title="Ayarlar" showBack onBack={jest.fn()} />);
    const leftRow = findByStyle(r, s => s.flexDirection === 'row' && s.flex === 1);
    expect(flat(leftRow?.props.style).alignItems).toBe('flex-start');
  });

  it('geri düğmesi varken başlık kutusu en az 48dp (tek satır düğmeyle hizalı kalır)', () => {
    const r = render(<ScreenHeader title="Ayarlar" showBack onBack={jest.fn()} />);
    const titleBox = findByStyle(r, s => s.flex === 1 && s.justifyContent === 'center');
    expect(flat(titleBox?.props.style).minHeight).toBe(48);
  });

  it('geri düğmesi yokken başlık kutusuna minHeight eklenmez (eski yükseklik korunur)', () => {
    const r = render(<ScreenHeader title="Ayarlar" />);
    const titleBox = findByStyle(r, s => s.flex === 1 && s.justifyContent === 'center');
    expect(flat(titleBox?.props.style).minHeight).toBeUndefined();
  });

  it('alt başlık 1.3x ile sınırlı; başlık varsayılan tavanında (1.5)', () => {
    const r = render(<ScreenHeader title="Ayarlar" subtitle="Uygulama Tercihleri" />);
    expect(r.getByText('Uygulama Tercihleri').props.maxFontSizeMultiplier).toBe(1.3);
    expect(r.getByText('Ayarlar').props.maxFontSizeMultiplier).toBe(1.5);
  });
});
