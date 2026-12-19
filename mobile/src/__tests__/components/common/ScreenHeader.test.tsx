/**
 * ScreenHeader — geri dugmesi 48x48 seffaf dokunma kabi (gorsel 38x38 ic View'de).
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
