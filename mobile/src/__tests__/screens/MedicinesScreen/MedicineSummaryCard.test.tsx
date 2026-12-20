/**
 * MedicineSummaryCard — Tedavi Ozeti karti: ham 10/12/13sp Text yok (ThemedText),
 * metrik etiketleri >= 12sp, 'Ekle' dugmesi >= 48dp (Kolay Mod 56).
 */

import React from 'react';
import { render } from '@testing-library/react-native';

jest.mock('react-native', () => ({
  __esModule: true,
  View: 'View',
  Text: 'Text',
  TouchableOpacity: 'TouchableOpacity',
  StyleSheet: {
    create: <T,>(s: T): T => s,
    flatten: (s: unknown) => s,
  },
}));
jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'MaterialCommunityIcons');
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'LinearGradient' }));
jest.mock('../../../components/common/ThemedText', () => ({ ThemedText: 'ThemedText' }));
jest.mock('../../../hooks/useSeniorMode', () => ({ useSeniorMode: jest.fn(() => false) }));

import { MedicineSummaryCard } from '../../../screens/MedicinesScreen/components/MedicineSummaryCard';
import { useSeniorMode } from '../../../hooks/useSeniorMode';
import { SENIOR_TOUCH_TARGET } from '../../../theme/a11y';
import type { ThemeColors } from '../../../contexts/ThemeContext';

const mockUseSeniorMode = useSeniorMode as jest.Mock;

const colors = {
  primary: '#0D9488',
  text: '#0F172A',
  textMuted: '#64748B',
  textSecondary: '#475569',
  textOnPrimary: '#FFFFFF',
  success: '#10B981',
  error: '#EF4444',
} as unknown as ThemeColors;

const flat = (style: unknown): Record<string, number> =>
  Object.assign({}, ...[style].flat(Infinity).filter(Boolean));

const byText = (r: ReturnType<typeof render>, text: string) =>
  r.UNSAFE_root.findAllByType('ThemedText' as never).find(
    (n: { props: { children?: unknown } }) => n.props.children === text
  )!;

function setup() {
  return render(
    <MedicineSummaryCard
      totalCount={5}
      activeCount={4}
      lowStockCount={2}
      nextUpcomingTime="08:00"
      onAddMedicine={jest.fn()}
      colors={colors}
      isDark={false}
      language="tr"
    />
  );
}

describe('MedicineSummaryCard', () => {
  beforeEach(() => mockUseSeniorMode.mockReturnValue(false));

  it('ham Text kullanmaz; tum yazilar ThemedText', () => {
    const r = setup();
    expect(r.UNSAFE_root.findAllByType('Text' as never)).toHaveLength(0);
    expect(r.UNSAFE_root.findAllByType('ThemedText' as never).length).toBeGreaterThanOrEqual(8);
  });

  it('metrik etiketleri en az 12sp', () => {
    const r = setup();
    for (const label of ['Aktif İlaç', 'Stok Durumu', 'Sıradaki Doz']) {
      const node = byText(r, label);
      expect(flat(node.props.style).fontSize).toBeGreaterThanOrEqual(12);
    }
  });

  it("'Ekle' dugmesi en az 48dp", () => {
    const r = setup();
    const btn = r.getByLabelText('İlaç Ekle');
    const style = flat(btn.props.style);
    expect(style.minHeight).toBeGreaterThanOrEqual(48);
    expect(style.minWidth).toBeGreaterThanOrEqual(48);
  });

  it("Kolay Mod'da dugme 56dp, etiket 16sp", () => {
    mockUseSeniorMode.mockReturnValue(true);
    const r = setup();
    const style = flat(r.getByLabelText('İlaç Ekle').props.style);
    expect(style.minHeight).toBe(SENIOR_TOUCH_TARGET);
    expect(flat(byText(r, 'Stok Durumu').props.style).fontSize).toBeGreaterThanOrEqual(16);
  });
});
