import React, { cloneElement, isValidElement, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Switch,
  ActivityIndicator,
  type SwitchProps,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { SettingIcon } from './SettingIcon';
import { SettingRowProps } from './types';
import { useHaptics } from '../../hooks/useHaptics';
import { useTheme } from '../../contexts/ThemeContext';
import { createSettingsStyles } from './styles';
import { useLargeFontScale } from '../../hooks/useLargeFontScale';

/** Büyük yazıda da satırda kalan (küçük) sağ öğe türleri. */
const INLINE_RIGHT_TYPES: ReadonlySet<unknown> = new Set([Switch, Ionicons, ActivityIndicator]);

export const SettingRow: React.FC<SettingRowProps> = ({
  icon,
  label,
  description,
  value,
  onPress,
  rightElement,
  showChevron = false,
  chevronDirection = 'forward',
  labelColor,
  chevronColor,
}) => {
  const { colors, isDark } = useTheme();
  const styles = createSettingsStyles(colors, isDark);
  const largeFont = useLargeFontScale();

  const getChevronName = (): string => {
    switch (chevronDirection) {
      case 'up':
        return 'chevron-up';
      case 'down':
        return 'chevron-down';
      default:
        return 'chevron-forward';
    }
  };

  // Etiketsiz Switch'e satirin etiketi/aciklamasi verilir; ekran okuyucu "anahtar" yerine
  // ayarin adini okur. Acik accessibilityLabel verilmisse ezilmez.
  const resolvedRight =
    isValidElement(rightElement) &&
    rightElement.type === Switch &&
    (rightElement.props as SwitchProps).accessibilityLabel == null
      ? cloneElement(rightElement as React.ReactElement<SwitchProps>, {
          accessibilityLabel: label,
          accessibilityHint: description,
        })
      : rightElement;

  // Buyuk yazida sagdaki deger/secici basligin altina iner; Switch, kucuk ikon ve
  // ActivityIndicator kucuk oldugu icin satirda kalir.
  const stacked =
    largeFont &&
    (resolvedRight
      ? !(isValidElement(resolvedRight) && INLINE_RIGHT_TYPES.has(resolvedRight.type))
      : !!value);

  const content = (
    <View style={[styles.settingRow, stacked && styles.settingRowStacked]}>
      <View style={[styles.settingInfo, stacked && styles.settingInfoStacked]}>
        <SettingIcon {...icon} />
        <View style={styles.settingTextContainer}>
          <Text style={[styles.settingLabel, labelColor ? { color: labelColor } : undefined]}>
            {label}
          </Text>
          {description && <Text style={styles.settingDescription}>{description}</Text>}
        </View>
      </View>
      {resolvedRight ? (
        stacked ? (
          <View style={styles.settingRightStacked}>{resolvedRight}</View>
        ) : (
          resolvedRight
        )
      ) : value || showChevron ? (
        <View style={[styles.settingValueContainer, stacked && styles.settingRightStacked]}>
          {value && <Text style={styles.settingValue}>{value}</Text>}
          {showChevron && (
            <Ionicons
              name={getChevronName()}
              size={value ? 16 : 18}
              color={chevronColor || colors.textMuted}
            />
          )}
        </View>
      ) : null}
    </View>
  );

  if (onPress) {
    return (
      <HapticSettingRow
        onPress={onPress}
        label={label}
        description={description}
        chevronDirection={chevronDirection}
      >
        {content}
      </HapticSettingRow>
    );
  }

  return (
    <View accessibilityLabel={label} accessibilityRole="text">
      {content}
    </View>
  );
};

/**
 * HapticSettingRow — Sprint 64: light haptic on press.
 */
function HapticSettingRow({
  onPress,
  label,
  description,
  chevronDirection,
  children,
}: {
  onPress: () => void;
  label: string;
  description?: string;
  chevronDirection?: 'up' | 'down' | 'forward';
  children: React.ReactNode;
}) {
  const haptics = useHaptics();
  const handlePress = useCallback(() => {
    haptics.light();
    onPress();
  }, [haptics, onPress]);
  return (
    <TouchableOpacity
      onPress={handlePress}
      activeOpacity={0.7}
      accessibilityLabel={label}
      accessibilityHint={description || `${label} ayarını değiştirmek için dokunun`}
      accessibilityRole="button"
      accessibilityState={
        chevronDirection === 'up' || chevronDirection === 'down'
          ? { expanded: chevronDirection === 'up' }
          : undefined
      }
    >
      {children}
    </TouchableOpacity>
  );
}
