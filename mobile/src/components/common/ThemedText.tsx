/**
 * ThemedText — Sprint 102.8 (Clinical Clarity)
 *
 * CC spec typography scale: Hanken Grotesk (headlines) + Inter (body/labels).
 * Yeni component'lerde kullanılacak; mevcut inline Text'lere dokunulmaz (CLAUDE.md
 * sıfır davranış değişimi).
 *
 * FontFamily isimleri app.config.json expo-font plugin'indeki key'lerle eşleşmeli.
 * Font yüklenmediğinde sistem fontuna düşer (graceful degradation).
 */

import React from 'react';
import { Text, StyleSheet, type TextStyle, type StyleProp } from 'react-native';
import * as ThemeContextModule from '../../contexts/ThemeContext';
import * as ResponsiveLayoutModule from '../../hooks/useResponsiveLayout';
import { useSeniorMode } from '../../hooks/useSeniorMode';
import {
  SENIOR_MAX_FONT_SIZE_MULTIPLIER,
  seniorFontSize,
  seniorLineHeight,
} from '../../theme/a11y';

function useThemeSafeFallback() {
  const mod = ThemeContextModule as any;
  if (typeof mod.useThemeSafe === 'function') {
    return mod.useThemeSafe();
  }
  if (typeof mod.useTheme === 'function') {
    try {
      return mod.useTheme();
    } catch {
      return undefined;
    }
  }
  return undefined;
}

export type ThemedTextVariant =
  | 'headlineLg' // 28/700/-0.4 letterSpacing — screen title
  | 'headlineMd' // 22/600/-0.2 — medication name on cards
  | 'bodyLg' // 16/400 — medication instructions
  | 'bodyMd' // 14/400 — secondary metadata
  | 'labelMd' // 14/500 — input labels
  | 'labelSm'; // 14/500 — timestamps, dosage units

interface ThemedTextProps {
  variant: ThemedTextVariant;
  children: React.ReactNode;
  color?: string;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  /** Varsayılan tavanı yalnız DÜŞÜREBİLİR (ör. ikincil alt başlıklar); yükseltmez. */
  maxFontSizeMultiplier?: number;
}

const VARIANT_STYLES: Record<ThemedTextVariant, TextStyle> = {
  headlineLg: {
    fontFamily: 'HankenGroteskBold',
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.4,
    lineHeight: 36,
  },
  headlineMd: {
    fontFamily: 'HankenGroteskSemiBold',
    fontSize: 22,
    fontWeight: '600',
    letterSpacing: -0.2,
    lineHeight: 28,
  },
  bodyLg: {
    fontFamily: 'InterRegular',
    fontSize: 16,
    fontWeight: '400',
    lineHeight: 24,
  },
  bodyMd: {
    fontFamily: 'InterRegular',
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 20,
  },
  labelMd: {
    fontFamily: 'InterMedium',
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 20,
    letterSpacing: 0.1,
  },
  labelSm: {
    fontFamily: 'InterMedium',
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 20,
    letterSpacing: 0.1,
  },
};

/**
 * Kolay Mod'da büyüyen varyantlar. Başlıklar BİLEREK hariç: Kolay Mod'da başlık
 * ölçeği sabit tutulur (ScreenHeader artık 2 satıra izin veriyor ama bu karar bilerek
 * korunuyor; başlık zaten 28sp ve sistem yazı boyutuyla 1.5 tavanına kadar büyür).
 */
const SENIOR_SCALED_VARIANTS: ReadonlySet<ThemedTextVariant> = new Set<ThemedTextVariant>([
  'bodyLg',
  'bodyMd',
  'labelMd',
  'labelSm',
]);

/** Başlıklar: 28sp x 1.5 = 42sp zaten büyük; daha fazlası satır sayısını patlatır. */
const HEADLINE_VARIANTS: ReadonlySet<ThemedTextVariant> = new Set<ThemedTextVariant>([
  'headlineLg',
  'headlineMd',
]);

/** Sistem yazı boyutu tavanları (Kolay Mod kapalıyken). Gövde/etiket %200 (WCAG 1.4.4). */
export const HEADLINE_MAX_FONT_SIZE_MULTIPLIER = 1.5;
export const BODY_MAX_FONT_SIZE_MULTIPLIER = 2;

function useResponsiveMultiplier(): number {
  try {
    const mod = ResponsiveLayoutModule as any;
    if (typeof mod.useResponsiveLayout === 'function') {
      const layout = mod.useResponsiveLayout();
      if (layout && typeof layout.fontSizeMultiplier === 'number') {
        return layout.fontSizeMultiplier;
      }
    }
  } catch {
    // Tests or environments without Dimensions fallback safely to 1.0
  }
  return 1.0;
}

export function ThemedText({
  variant,
  children,
  color,
  style,
  numberOfLines,
  maxFontSizeMultiplier,
}: ThemedTextProps) {
  const theme = useThemeSafeFallback();
  const textColor = color ?? theme?.colors?.text ?? '#0F172A';
  const multiplier = useResponsiveMultiplier();
  // Hook koşulsuz çağrılmalı (rules-of-hooks); bayrak kapalıyken çıktı değişmez.
  const senior = useSeniorMode();

  const baseStyle = VARIANT_STYLES[variant];
  let scaledStyle: TextStyle | null =
    multiplier > 1 && baseStyle.fontSize
      ? {
          fontSize: Math.round(baseStyle.fontSize * multiplier),
          lineHeight: baseStyle.lineHeight
            ? Math.round(baseStyle.lineHeight * multiplier)
            : undefined,
        }
      : null;

  // Tavan yalnız ölçeklenen varyantlara bağlı: başlıklar 1.5 tavanını korur, gövde/etiket 2.0.
  const seniorScaled = senior && SENIOR_SCALED_VARIANTS.has(variant);

  if (seniorScaled && baseStyle.fontSize) {
    // Mevcut responsive ölçeğin ÜZERİNE uygulanır; yalnız boyut değiştiğinde stil eklenir.
    const size0 = scaledStyle?.fontSize ?? baseStyle.fontSize;
    const line0 = scaledStyle ? scaledStyle.lineHeight : baseStyle.lineHeight;
    const size1 = seniorFontSize(size0, true);
    scaledStyle = { fontSize: size1, lineHeight: seniorLineHeight(line0, size0, size1) };
  }

  const defaultCap = seniorScaled
    ? SENIOR_MAX_FONT_SIZE_MULTIPLIER
    : HEADLINE_VARIANTS.has(variant)
      ? HEADLINE_MAX_FONT_SIZE_MULTIPLIER
      : BODY_MAX_FONT_SIZE_MULTIPLIER;

  return (
    <Text
      style={[baseStyle, scaledStyle, { color: textColor }, style]}
      numberOfLines={numberOfLines}
      allowFontScaling
      maxFontSizeMultiplier={
        maxFontSizeMultiplier === undefined
          ? defaultCap
          : Math.min(defaultCap, maxFontSizeMultiplier)
      }
    >
      {children}
    </Text>
  );
}

// Style referansı için dışa açık (testlerde veya override'larda kullanılabilir)
export const ThemedTextStyles = StyleSheet.create(VARIANT_STYLES);
