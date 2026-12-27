/**
 * OptionRow — bir seçim listesinin satırı (melodi, tema, dil, erteleme süresi, kategori...).
 *
 * Göz satır başındadır; seçili satır `primaryLight` zemin + kalın etiket alır. Tek seçimde
 * `radio`, çoklu seçimde `checkbox` rolü verilir; görsel aynıdır.
 */
import React from 'react';
import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { MIN_FONT_SIZE } from '../../theme/a11y';
import { getMenuColors, MENU } from '../../theme/menu';
import { spacing } from '../../theme/tokens';
import { SelectionEye } from './SelectionEye';

export interface OptionRowProps {
  label: string;
  description?: string;
  selected: boolean;
  onPress: () => void;
  /** Etiketin solunda ek görsel (renk örneği, bayrak, ilaç formu ikonu). */
  leading?: React.ReactNode;
  /** Satır sonunda ek görsel (çalıyor göstergesi gibi). */
  trailing?: React.ReactNode;
  multiple?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
}

export function OptionRow({
  label,
  description,
  selected,
  onPress,
  leading,
  trailing,
  multiple = false,
  disabled = false,
  accessibilityLabel,
  accessibilityHint,
  testID,
}: OptionRowProps) {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
      accessibilityRole={multiple ? 'checkbox' : 'radio'}
      accessibilityState={{ checked: selected, disabled }}
      accessibilityLabel={accessibilityLabel ?? (description ? `${label}, ${description}` : label)}
      accessibilityHint={accessibilityHint}
      testID={testID}
      style={[
        styles.row,
        selected && { backgroundColor: menu.selectedSurface },
        disabled && styles.disabled,
      ]}
    >
      <SelectionEye selected={selected} />
      {leading}
      <View style={styles.texts}>
        <Text style={[styles.label, { color: menu.label }, selected && styles.labelSelected]}>
          {label}
        </Text>
        {description ? (
          <Text style={[styles.description, { color: menu.secondaryText }]}>{description}</Text>
        ) : null}
      </View>
      {trailing}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: MENU.row.sheet,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: MENU.radius.action,
  },
  disabled: {
    opacity: 0.5,
  },
  texts: {
    flex: 1,
  },
  label: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '500',
  },
  labelSelected: {
    fontWeight: '700',
  },
  description: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
  },
});
