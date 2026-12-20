import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';

jest.mock('react-native', () => ({
  __esModule: true,
  View: 'View',
  Text: 'Text',
  StyleSheet: {
    create: <T,>(s: T): T => s,
    flatten: <T,>(s: T): T => s,
  },
  // Gercek TouchableOpacity varsayilan olarak accessible'dir; getByRole bunu ister.
  TouchableOpacity: (props: Record<string, unknown>) =>
    require('react').createElement('TouchableOpacity', { accessible: true, ...props }),
  Platform: {
    OS: 'android',
    select: (objs: any) => objs.android || objs.default,
  },
}));

import { PricingOptionCard } from '../../../screens/PremiumScreen/components/PricingOptionCard';
import { createThemeMock } from '../../helpers/themeMock';
import { darkColors } from '../../../contexts/ThemeContext';
import { contrastRatio } from '../../../theme/contrast';
import { ACCENT_LIST, derivePrimaryTokens } from '../../../theme/palettes';

type Style = Record<string, unknown> | Style[] | null | undefined | false;
/** StyleSheet.flatten bu dosyada kimlik olarak mock'lu; iç içe dizileri elle birleştirir. */
const flatten = (style: Style): Record<string, string> =>
  Array.isArray(style)
    ? Object.assign({}, ...style.map(flatten))
    : ((style || {}) as Record<string, string>);

describe('PricingOptionCard Component', () => {
  const colors = createThemeMock();

  it('renders Lifetime (Ömür Boyu) option with special best-value badge', () => {
    const onSelect = jest.fn();
    const { getByText } = render(
      <PricingOptionCard
        period="lifetime"
        isSelected={true}
        onSelect={onSelect}
        price="₺499,99"
        colors={colors}
        language="tr"
      />
    );

    expect(getByText('Ömür Boyu')).toBeTruthy();
    expect(getByText('₺499,99')).toBeTruthy();
    expect(getByText('⭐ EN POPÜLER — TEK SEFERLİK')).toBeTruthy();
    expect(getByText('Abonelik yok, sonsuza dek kullanım')).toBeTruthy();
  });

  it('renders Yearly option with savings badge and triggers selection', () => {
    const onSelect = jest.fn();
    const { getByText } = render(
      <PricingOptionCard
        period="yearly"
        isSelected={false}
        onSelect={onSelect}
        price="₺349,99"
        savingsPercentage={42}
        pricePerMonth="≈ ₺29,17 / ay"
        colors={colors}
        language="tr"
      />
    );

    expect(getByText('Yıllık')).toBeTruthy();
    expect(getByText('%42 TASARRUF')).toBeTruthy();

    fireEvent.press(getByText('Yıllık'));
    expect(onSelect).toHaveBeenCalled();
  });

  it('exposes the card as a radio with checked state mirroring isSelected', () => {
    const { getByRole, rerender } = render(
      <PricingOptionCard
        period="yearly"
        isSelected={true}
        onSelect={jest.fn()}
        price="₺349,99"
        colors={colors}
        language="tr"
      />
    );
    expect(getByRole('radio', { checked: true })).toBeTruthy();

    rerender(
      <PricingOptionCard
        period="yearly"
        isSelected={false}
        onSelect={jest.fn()}
        price="₺349,99"
        colors={colors}
        language="tr"
      />
    );
    expect(getByRole('radio', { checked: false })).toBeTruthy();
  });

  it('builds an accessibility label containing plan, price, period and per-month hint', () => {
    const { getByRole } = render(
      <PricingOptionCard
        period="yearly"
        isSelected={false}
        onSelect={jest.fn()}
        price="₺349,99"
        pricePerMonth="≈ ₺29,17 / ay"
        colors={colors}
        language="tr"
      />
    );
    expect(getByRole('radio').props.accessibilityLabel).toBe('Yıllık, ₺349,99/yıl, ≈ ₺29,17 / ay');
  });

  it('uses the one-time suffix and plain Turkish plan label for lifetime', () => {
    const { getByRole } = render(
      <PricingOptionCard
        period="lifetime"
        isSelected={false}
        onSelect={jest.fn()}
        price="₺499,99"
        colors={colors}
        language="tr"
      />
    );
    expect(getByRole('radio').props.accessibilityLabel).toBe('Ömür Boyu, ₺499,99 / tek sefer');
  });

  describe('rozet kontrastı (WCAG AA 4,5:1)', () => {
    const badgeRatio = (node: {
      props: { style?: Style };
      parent: { props: { style?: Style } } | null;
    }): number => {
      const text = flatten(node.props.style).color;
      const bg = flatten(node.parent!.props.style).backgroundColor;
      return contrastRatio(text, bg) as number;
    };

    it('"EN POPÜLER" rozeti paletten bağımsız en az 4,5:1', () => {
      const { getByText } = render(
        <PricingOptionCard
          period="lifetime"
          isSelected={false}
          onSelect={jest.fn()}
          price="₺499,99"
          colors={colors}
          language="tr"
        />
      );
      expect(badgeRatio(getByText('⭐ EN POPÜLER — TEK SEFERLİK'))).toBeGreaterThanOrEqual(4.5);
    });

    it.each(ACCENT_LIST)('koyu tema, palet $id: "TASARRUF" rozeti en az 4,5:1', palette => {
      const tokens = derivePrimaryTokens(
        palette,
        true,
        darkColors.textOnPrimary,
        darkColors.surfaceContainer
      );
      const { getByText } = render(
        <PricingOptionCard
          period="yearly"
          isSelected={false}
          onSelect={jest.fn()}
          price="₺349,99"
          savingsPercentage={42}
          colors={{ ...darkColors, ...tokens }}
          language="tr"
        />
      );
      expect(badgeRatio(getByText('%42 TASARRUF'))).toBeGreaterThanOrEqual(4.5);
    });
  });
  describe('yazı boyutu tabanı', () => {
    it('rozet en az 12sp, fiyat altı açıklaması MIN_FONT_SIZE (14sp)', () => {
      const { getByText } = render(
        <PricingOptionCard
          period="lifetime"
          isSelected={false}
          onSelect={jest.fn()}
          price="₺499,99"
          colors={colors}
          language="tr"
        />
      );
      const badgeSize = flatten(getByText('⭐ EN POPÜLER — TEK SEFERLİK').props.style).fontSize;
      const noteSize = flatten(
        getByText('Abonelik yok, sonsuza dek kullanım').props.style
      ).fontSize;
      expect(Number(badgeSize)).toBeGreaterThanOrEqual(12);
      expect(Number(noteSize)).toBeGreaterThanOrEqual(14);
    });
  });
});
