/**
 * Chip — filtre, dönem ve kısa değer seçimi ("Dolu Göz" menü dili).
 *
 * - Göz yeri baştan ayrılmıştır (seçili değilken boş halka), böylece seçince çipin genişliği
 *   değişmez ve satır zıplamaz.
 * - `labelInEye`: çipin kendisi gözdür, seçilince tümü dolar. Yalnız haftanın günleri gibi yedisi
 *   bir satıra sığması gereken kısa etiketlerde; etiketin uzunluğuna bakılıp kendiliğinden
 *   seçilmez, yoksa aynı grupta "3x" ile "Özel" ayrı çizilir.
 */

import React from 'react';
import { View, Text, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { MotiPressable } from './MotiPressable';
import { SelectionEye } from './SelectionEye';
import { useTheme } from '../../contexts/ThemeContext';
import { MIN_FONT_SIZE, MIN_TOUCH_TARGET } from '../../theme/a11y';
import { getMenuColors, MENU } from '../../theme/menu';
import { spacing } from '../../theme/tokens';

export interface ChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** Etiketin solunda ek görsel (renk örneği gibi). */
  icon?: React.ReactNode;
  disabled?: boolean;
  /** Etiket gözün içine yazılır (takvim günü gibi). */
  labelInEye?: boolean;
  /** Tek seçim grubunda `radio`, çoklu seçimde `checkbox`; filtrede `button`. */
  role?: 'button' | 'radio' | 'checkbox';
  accessibilityLabel?: string;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

export function Chip({
  label,
  selected,
  onPress,
  icon,
  disabled = false,
  labelInEye = false,
  role = 'button',
  accessibilityLabel,
  testID,
  style,
}: ChipProps) {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);

  const surface = labelInEye
    ? {
        backgroundColor: selected ? menu.eyeFill : menu.groupSurface,
        borderColor: selected ? menu.eyeFill : menu.outline,
      }
    : {
        backgroundColor: selected ? menu.selectedSurface : menu.groupSurface,
        borderColor: selected ? menu.selectedSurface : menu.outline,
      };

  return (
    <MotiPressable
      onPress={onPress}
      disabled={disabled}
      onPressHaptic="selection"
      scaleTo={0.97}
      accessibilityRole={role}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={
        role === 'button' ? { selected, disabled } : { checked: selected, disabled }
      }
      testID={testID}
      style={[styles.touch, disabled && styles.disabled, style]}
    >
      <View style={[styles.fill, labelInEye ? styles.fillEye : styles.fillLong, surface]}>
        {labelInEye ? null : <SelectionEye selected={selected} size={MENU.eye.sm} />}
        {icon}
        <Text
          style={[
            styles.label,
            { color: selected && labelInEye ? menu.onEye : menu.label },
            selected && styles.labelSelected,
          ]}
        >
          {label}
        </Text>
      </View>
    </MotiPressable>
  );
}

const VISUAL_HEIGHT = 44;

const styles = StyleSheet.create({
  touch: {
    minHeight: MIN_TOUCH_TARGET,
    minWidth: MIN_TOUCH_TARGET,
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.5,
  },
  fill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: VISUAL_HEIGHT,
    borderRadius: VISUAL_HEIGHT / 2,
    borderWidth: 1,
    paddingVertical: spacing.xs,
  },
  fillLong: {
    paddingLeft: spacing.md,
    paddingRight: spacing.lg,
  },
  fillEye: {
    minWidth: VISUAL_HEIGHT,
    paddingHorizontal: spacing.sm,
  },
  label: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    fontWeight: '500',
    flexShrink: 1,
  },
  labelSelected: {
    fontWeight: '700',
  },
});
