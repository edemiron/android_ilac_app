import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  type ViewStyle,
  type TextStyle,
  type StyleProp,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../../contexts/ThemeContext';
import { spacing } from '../../theme/tokens';
import { getMenuColors, MENU } from '../../theme/menu';
import { TARGET_TOUCH_TARGET } from '../../theme/a11y';
import { pickOnColor, readableOn } from '../../theme/contrast';

export type ClinicalButtonVariant =
  | 'primary'
  | 'secondary'
  | 'inverted'
  | 'outlined'
  | 'danger'
  | 'dangerOutline'
  | 'tertiary';

export type ClinicalButtonSize = 'sm' | 'md' | 'lg';

export interface ClinicalButtonProps {
  title: string;
  onPress: () => void;
  variant?: ClinicalButtonVariant;
  size?: ClinicalButtonSize;
  icon?: string;
  iconPosition?: 'left' | 'right';
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  /** Başlık tek başına bağlam vermiyorsa (listede tekrar eden "Hatırlat" gibi) tam cümle. */
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
}

export function ClinicalButton({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  iconPosition = 'left',
  loading = false,
  disabled = false,
  fullWidth = false,
  style,
  textStyle,
  accessibilityLabel,
  accessibilityHint,
  testID,
}: ClinicalButtonProps) {
  const { colors, isDark } = useTheme();
  const menu = getMenuColors(colors);

  // Boyutlara göre padding ve font boyutu
  const getSizeStyles = (): { container: ViewStyle; text: TextStyle; iconSize: number } => {
    switch (size) {
      case 'sm':
        return {
          container: {
            paddingVertical: spacing.xs + 2,
            paddingHorizontal: spacing.md,
          },
          text: {
            fontSize: 14,
            lineHeight: 20,
          },
          iconSize: 16,
        };
      case 'lg':
        return {
          container: {
            paddingVertical: spacing.lg,
            paddingHorizontal: spacing.xxl,
          },
          text: {
            fontSize: 16,
            lineHeight: 22,
          },
          iconSize: 22,
        };
      case 'md':
      default:
        return {
          container: {
            paddingVertical: spacing.md,
            paddingHorizontal: spacing.lg,
          },
          text: {
            fontSize: 15,
            lineHeight: 20,
          },
          iconSize: 18,
        };
    }
  };

  // Varyanta göre renkler
  const getVariantStyles = (): { container: ViewStyle; text: TextStyle; iconColor: string } => {
    switch (variant) {
      case 'secondary':
        return {
          container: {
            backgroundColor: 'transparent',
            borderWidth: 1,
            borderColor: menu.outline,
          },
          text: {
            color: colors.text,
          },
          iconColor: colors.text,
        };
      case 'inverted': {
        // Ters dolgu: yazı rengi dolgudan kontrastla türetilir (sabit beyaz değil).
        const invertedFill = isDark ? '#F8FAFC' : '#0F172A';
        const onInverted = pickOnColor(invertedFill);
        return {
          container: {
            backgroundColor: invertedFill,
          },
          text: {
            color: onInverted,
          },
          iconColor: onInverted,
        };
      }
      case 'outlined':
        return {
          container: {
            backgroundColor: 'transparent',
            borderWidth: 1.5,
            borderColor: colors.primary,
          },
          text: {
            color: colors.primary,
          },
          iconColor: colors.primary,
        };
      // Yıkıcı yola giren ama henüz onaylamayan düğme: çerçeveli, yazısı kırmızı.
      case 'dangerOutline':
        return {
          container: {
            backgroundColor: menu.groupSurface,
            borderWidth: 1,
            borderColor: menu.outline,
          },
          text: {
            color: menu.danger,
          },
          iconColor: menu.danger,
        };
      case 'danger':
        return {
          container: {
            backgroundColor: menu.danger,
          },
          text: {
            color: pickOnColor(menu.danger),
          },
          iconColor: pickOnColor(menu.danger),
        };
      case 'tertiary':
        return {
          container: {
            backgroundColor: '#C36D4B', // Warm copper
          },
          text: {
            color: readableOn('#C36D4B'),
          },
          iconColor: readableOn('#C36D4B'),
        };
      case 'primary':
      default:
        return {
          container: {
            backgroundColor: colors.primary, // #0D9488
          },
          text: {
            color: colors.textOnPrimary,
          },
          iconColor: colors.textOnPrimary,
        };
    }
  };

  const sizeStyle = getSizeStyles();
  const variantStyle = getVariantStyles();

  return (
    <TouchableOpacity
      style={[
        styles.baseButton,
        sizeStyle.container,
        variantStyle.container,
        fullWidth && styles.fullWidth,
        disabled && styles.disabled,
        style,
      ]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
    >
      {loading ? (
        <ActivityIndicator size="small" color={variantStyle.text.color as string} />
      ) : (
        <>
          {icon && iconPosition === 'left' && (
            <Ionicons
              name={icon as any}
              size={sizeStyle.iconSize}
              color={variantStyle.iconColor}
              style={styles.leftIcon}
            />
          )}
          <Text style={[styles.baseText, sizeStyle.text, variantStyle.text, textStyle]}>
            {title}
          </Text>
          {icon && iconPosition === 'right' && (
            <Ionicons
              name={icon as any}
              size={sizeStyle.iconSize}
              color={variantStyle.iconColor}
              style={styles.rightIcon}
            />
          )}
        </>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  // Köşeli = eylem (yuvarlak biçim yalnız seçili durum içindir).
  baseButton: {
    minHeight: TARGET_TOUCH_TARGET,
    borderRadius: MENU.radius.action,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullWidth: {
    width: '100%',
  },
  disabled: {
    opacity: 0.5,
  },
  baseText: {
    flexShrink: 1,
    fontWeight: '600',
    textAlign: 'center',
  },
  leftIcon: {
    marginRight: spacing.sm,
  },
  rightIcon: {
    marginLeft: spacing.sm,
  },
});
