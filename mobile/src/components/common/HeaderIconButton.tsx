/**
 * HeaderIconButton — ekran başlığındaki ikon eylemi (geri, bildirimler, menü, paylaş).
 * 48dp dokunma kutusu, 40dp köşeli görünüm: köşeli = eylem.
 */
import React from 'react';
import {
  TouchableOpacity,
  ActivityIndicator,
  View,
  Text,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../../contexts/ThemeContext';
import { MIN_TOUCH_TARGET } from '../../theme/a11y';
import { pickOnColor } from '../../theme/contrast';
import { getMenuColors, MENU } from '../../theme/menu';

const VISUAL_SIZE = 40;
/** Sayı rozeti: kısa sayı, etiketi üst düğmenin accessibilityLabel'ında okunur. */
const BADGE_FONT_SIZE = 12;

export interface HeaderIconButtonProps {
  icon: string;
  onPress: () => void;
  accessibilityLabel: string;
  accessibilityHint?: string;
  /** Sağ üstte sayı; 0/undefined ise gizli. */
  badge?: number;
  tone?: 'default' | 'danger';
  disabled?: boolean;
  /** Eylem sürüyor: ikon yerine ilerleme göstergesi, düğme kapalı. */
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function HeaderIconButton({
  icon,
  onPress,
  accessibilityLabel,
  accessibilityHint,
  badge,
  tone = 'default',
  disabled = false,
  loading = false,
  style,
  testID,
}: HeaderIconButtonProps) {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      testID={testID}
      style={[styles.touch, disabled && styles.disabled, style]}
    >
      <View style={[styles.box, { backgroundColor: menu.headerAction }]}>
        {loading ? (
          <ActivityIndicator size="small" color={menu.label} />
        ) : (
          <Ionicons
            name={icon as never}
            size={MENU.icon.header}
            color={tone === 'danger' ? menu.danger : menu.label}
          />
        )}
      </View>
      {badge ? (
        <View style={[styles.badge, { backgroundColor: menu.danger }]}>
          <Text
            style={[styles.badgeText, { color: pickOnColor(menu.danger) }]}
            maxFontSizeMultiplier={1.2}
          >
            {badge > 99 ? '99+' : badge}
          </Text>
        </View>
      ) : null}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  touch: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.5,
  },
  box: {
    width: VISUAL_SIZE,
    height: VISUAL_SIZE,
    borderRadius: MENU.radius.action,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: 0,
    right: 0,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontSize: BADGE_FONT_SIZE,
    fontWeight: '700',
  },
});
