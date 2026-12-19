/**
 * ThemedText.test.tsx — Sprint 102.8
 * CC spec typography scale: 6 varyant, fontFamily, fontSize, fontWeight,
 * letterSpacing doğru değerlerde mi?
 */

import React from 'react';
import { render } from '@testing-library/react-native';

jest.mock('react-native', () => ({
  __esModule: true,
  View: 'View',
  Text: 'Text',
  StyleSheet: {
    create: <T,>(s: T): T => s,
    flatten: <T,>(s: T): T => s,
  },
}));

jest.mock('../../../contexts/ThemeContext', () => ({
  useTheme: () => ({
    colors: { text: '#0F172A' },
    isDark: false,
  }),
  useThemeSafe: () => ({
    colors: { text: '#0F172A' },
    isDark: false,
  }),
}));

// Kolay Mod kancasi (store import zinciri bu kismi react-native mock'unda yuklenmesin)
jest.mock('../../../hooks/useSeniorMode', () => ({ useSeniorMode: jest.fn(() => false) }));

import { ThemedText, ThemedTextStyles } from '../../../components/common/ThemedText';
import type { ThemedTextVariant } from '../../../components/common/ThemedText';
import { useSeniorMode } from '../../../hooks/useSeniorMode';

const mockUseSeniorMode = useSeniorMode as jest.Mock;

function flatTextProps(variant: ThemedTextVariant) {
  const { UNSAFE_root } = render(<ThemedText variant={variant}>Metin</ThemedText>);
  const text = UNSAFE_root.findByType('Text');
  const flat = Object.assign({}, ...text.props.style.filter(Boolean));
  return { text, flat };
}

describe('ThemedText', () => {
  describe('variant styles (CC spec)', () => {
    it('headlineLg: 28/700/-0.4, HankenGroteskBold', () => {
      expect(ThemedTextStyles.headlineLg.fontSize).toBe(28);
      expect(ThemedTextStyles.headlineLg.fontWeight).toBe('700');
      expect(ThemedTextStyles.headlineLg.letterSpacing).toBe(-0.4);
      expect(ThemedTextStyles.headlineLg.fontFamily).toBe('HankenGroteskBold');
    });

    it('headlineMd: 22/600/-0.2, HankenGroteskSemiBold', () => {
      expect(ThemedTextStyles.headlineMd.fontSize).toBe(22);
      expect(ThemedTextStyles.headlineMd.fontWeight).toBe('600');
      expect(ThemedTextStyles.headlineMd.letterSpacing).toBe(-0.2);
      expect(ThemedTextStyles.headlineMd.fontFamily).toBe('HankenGroteskSemiBold');
    });

    it('bodyLg: 16/400, InterRegular', () => {
      expect(ThemedTextStyles.bodyLg.fontSize).toBe(16);
      expect(ThemedTextStyles.bodyLg.fontWeight).toBe('400');
      expect(ThemedTextStyles.bodyLg.fontFamily).toBe('InterRegular');
    });

    it('bodyMd: 14/400, InterRegular', () => {
      expect(ThemedTextStyles.bodyMd.fontSize).toBe(14);
      expect(ThemedTextStyles.bodyMd.fontWeight).toBe('400');
      expect(ThemedTextStyles.bodyMd.fontFamily).toBe('InterRegular');
    });

    it('labelMd: 14/500, InterMedium', () => {
      expect(ThemedTextStyles.labelMd.fontSize).toBe(14);
      expect(ThemedTextStyles.labelMd.fontWeight).toBe('500');
      expect(ThemedTextStyles.labelMd.fontFamily).toBe('InterMedium');
    });

    it('labelSm: 14/500, InterMedium (a11y MIN_FONT_SIZE tabani)', () => {
      expect(ThemedTextStyles.labelSm.fontSize).toBe(14);
      expect(ThemedTextStyles.labelSm.lineHeight).toBe(20);
      expect(ThemedTextStyles.labelSm.fontWeight).toBe('500');
      expect(ThemedTextStyles.labelSm.fontFamily).toBe('InterMedium');
    });
  });

  describe('render', () => {
    it('renders children', () => {
      const { getByText } = render(<ThemedText variant="bodyLg">İlaç adı</ThemedText>);
      expect(getByText('İlaç adı')).toBeTruthy();
    });

    it('numberOfLines prop aktarılır', () => {
      const { UNSAFE_root } = render(
        <ThemedText variant="headlineMd" numberOfLines={2}>
          Uzun başlık metni
        </ThemedText>
      );
      const text = UNSAFE_root.findByType('Text');
      expect(text.props.numberOfLines).toBe(2);
    });

    it('color override edilir', () => {
      const { UNSAFE_root } = render(
        <ThemedText variant="bodyLg" color="#FF6B6B">
          Özel renk
        </ThemedText>
      );
      const text = UNSAFE_root.findByType('Text');
      const flatStyle = Array.isArray(text.props.style)
        ? Object.assign({}, ...text.props.style.filter(Boolean))
        : text.props.style;
      expect(flatStyle.color).toBe('#FF6B6B');
    });

    it('color belirtilmezse theme.text kullanılır', () => {
      const { UNSAFE_root } = render(<ThemedText variant="bodyLg">Tema rengi</ThemedText>);
      const text = UNSAFE_root.findByType('Text');
      const flatStyle = Array.isArray(text.props.style)
        ? Object.assign({}, ...text.props.style.filter(Boolean))
        : text.props.style;
      expect(flatStyle.color).toBe('#0F172A');
    });

    it('fallback durumunda multiplier 1.0 olarak baz boyutta render edilir', () => {
      const { UNSAFE_root } = render(<ThemedText variant="bodyLg">Test</ThemedText>);
      const text = UNSAFE_root.findByType('Text');
      const flatStyle = Array.isArray(text.props.style)
        ? Object.assign({}, ...text.props.style.filter(Boolean))
        : text.props.style;
      expect(flatStyle.fontSize).toBe(16);
    });
  });

  describe('Kolay Mod (senior)', () => {
    afterEach(() => mockUseSeniorMode.mockReturnValue(false));

    it('kapaliyken tum varyantlar baz boyutta ve stil dizisi eskisiyle ayni', () => {
      mockUseSeniorMode.mockReturnValue(false);
      const variants = Object.keys(ThemedTextStyles) as ThemedTextVariant[];
      for (const variant of variants) {
        const { text, flat } = flatTextProps(variant);
        expect(flat.fontSize).toBe(ThemedTextStyles[variant].fontSize);
        expect(flat.lineHeight).toBe(ThemedTextStyles[variant].lineHeight);
        // [baseStyle, null, { color }, undefined]: ek stil ogesi eklenmez
        expect(text.props.style[1]).toBeNull();
        // Basliklar 1.5, govde/etiket 2.0 (WCAG 1.4.4)
        expect(text.props.maxFontSizeMultiplier).toBe(
          variant === 'headlineLg' || variant === 'headlineMd' ? 1.5 : 2
        );
      }
    });

    it('acikken govde/etiket varyantlari buyur, tavan 1.3 olur', () => {
      mockUseSeniorMode.mockReturnValue(true);

      const bodyMd = flatTextProps('bodyMd');
      expect(bodyMd.flat.fontSize).toBe(17);
      expect(bodyMd.flat.lineHeight).toBe(24);
      expect(bodyMd.text.props.maxFontSizeMultiplier).toBe(1.3);

      expect(flatTextProps('bodyLg').flat.fontSize).toBe(19);
      expect(flatTextProps('labelMd').flat.fontSize).toBe(17);
      const labelSm = flatTextProps('labelSm');
      expect(labelSm.flat.fontSize).toBe(17);
      expect(labelSm.flat.lineHeight).toBe(24);
      expect(labelSm.text.props.maxFontSizeMultiplier).toBe(1.3);
    });

    it('acikken basliklar DEGISMEZ (numberOfLines=1 kirpma riski)', () => {
      mockUseSeniorMode.mockReturnValue(true);

      const lg = flatTextProps('headlineLg');
      expect(lg.flat.fontSize).toBe(28);
      expect(lg.flat.lineHeight).toBe(36);
      expect(lg.text.props.style[1]).toBeNull();
      // Tavan da 1.5'te kalmali: 1.3'e inerse buyuk sistem yazisinda baslik kuculur.
      expect(lg.text.props.maxFontSizeMultiplier).toBe(1.5);

      const md = flatTextProps('headlineMd');
      expect(md.flat.fontSize).toBe(22);
      expect(md.text.props.maxFontSizeMultiplier).toBe(1.5);
    });
  });
});
