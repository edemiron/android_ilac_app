import React, { isValidElement, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Switch,
  ActivityIndicator,
  StyleSheet,
  type SwitchProps,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { SettingIcon } from './SettingIcon';
import { SettingRowProps } from './types';
import { useHaptics } from '../../hooks/useHaptics';
import { useTheme } from '../../contexts/ThemeContext';
import { useLargeFontScale } from '../../hooks/useLargeFontScale';
import { InertControl, TogglePressable } from '../common/ToggleRow';
import { MenuSwitch } from '../common/MenuSwitch';
import { MIN_FONT_SIZE } from '../../theme/a11y';
import { getMenuColors, MENU } from '../../theme/menu';
import { spacing } from '../../theme/tokens';

/** Büyük yazıda da satırda kalan (küçük) sağ öğe türleri. */
const INLINE_RIGHT_TYPES: ReadonlySet<unknown> = new Set([MenuSwitch, Ionicons, ActivityIndicator]);

export const SettingRow: React.FC<SettingRowProps> = ({
  icon,
  label,
  description,
  value,
  onPress,
  rightElement,
  showChevron = false,
  chevronDirection = 'forward',
  destructive = false,
}) => {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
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

  // Verilen <Switch> ortak anahtar görünümüyle (tek renk kümesi + "Açık/Kapalı") çizilir.
  // Etiketsiz Switch'e satirin etiketi/aciklamasi verilir; ekran okuyucu "anahtar" yerine
  // ayarin adini okur. Acik accessibilityLabel verilmisse ezilmez.
  const switchProps =
    isValidElement(rightElement) && rightElement.type === Switch
      ? (rightElement.props as SwitchProps)
      : undefined;
  const resolvedRight = switchProps ? (
    <MenuSwitch
      value={switchProps.value === true}
      onValueChange={switchProps.onValueChange}
      disabled={switchProps.disabled}
      testID={switchProps.testID}
      accessibilityLabel={switchProps.accessibilityLabel ?? label}
      accessibilityHint={
        switchProps.accessibilityLabel == null ? description : switchProps.accessibilityHint
      }
    />
  ) : (
    rightElement
  );

  // Satirda onPress yoksa ve sag oge calisan bir Switch ise TUM satir Switch'i cevirir
  // (Switch yalniz 46x27dp; etikete dokunmak da toggle etmeli). onPress'li satirlar
  // (ornegin sheet acan satir) kendi eylemini korur; Switch'i ayri calisir.
  const toggleRow =
    !onPress &&
    switchProps &&
    typeof switchProps.onValueChange === 'function' &&
    !switchProps.disabled
      ? switchProps
      : undefined;

  // Buyuk yazida sagdaki deger/secici basligin altina iner; Switch, kucuk ikon ve
  // ActivityIndicator kucuk oldugu icin satirda kalir.
  const stacked =
    largeFont &&
    (resolvedRight
      ? !(isValidElement(resolvedRight) && INLINE_RIGHT_TYPES.has(resolvedRight.type))
      : !!value);

  const content = (
    <View style={[styles.row, { borderTopColor: menu.hairline }, stacked && styles.rowStacked]}>
      <View style={[styles.info, stacked && styles.infoStacked]}>
        <SettingIcon name={icon} destructive={destructive} />
        <View style={styles.texts}>
          <Text style={[styles.label, { color: destructive ? menu.danger : menu.label }]}>
            {label}
          </Text>
          {description ? (
            <Text style={[styles.description, { color: menu.secondaryText }]}>{description}</Text>
          ) : null}
        </View>
      </View>
      {resolvedRight ? (
        stacked ? (
          <View style={styles.rightStacked}>{resolvedRight}</View>
        ) : toggleRow ? (
          <InertControl>{resolvedRight}</InertControl>
        ) : (
          resolvedRight
        )
      ) : value || showChevron ? (
        <View style={[styles.valueContainer, stacked && styles.rightStacked]}>
          {value ? <Text style={[styles.value, { color: menu.label }]}>{value}</Text> : null}
          {showChevron && (
            <Ionicons
              name={getChevronName()}
              size={20}
              color={destructive ? menu.danger : colors.textMuted}
            />
          )}
        </View>
      ) : null}
    </View>
  );

  if (toggleRow) {
    return (
      <TogglePressable
        value={toggleRow.value === true}
        onValueChange={toggleRow.onValueChange as (next: boolean) => void}
        label={label}
        hint={description}
      >
        {content}
      </TogglePressable>
    );
  }

  if (onPress) {
    return (
      <HapticSettingRow
        onPress={onPress}
        label={label}
        description={description}
        value={value}
        chevronDirection={chevronDirection}
      >
        {content}
      </HapticSettingRow>
    );
  }

  // Bilgi satırı: etiket, değer ve açıklama tek odakta okunur.
  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={[label, value, description].filter(Boolean).join(', ')}
    >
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
  value,
  chevronDirection,
  children,
}: {
  onPress: () => void;
  label: string;
  description?: string;
  value?: string;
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
      accessibilityHint={description}
      accessibilityValue={value ? { text: value } : undefined}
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

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: MENU.row.list,
    borderTopWidth: 1,
  },
  info: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    // Sagdaki deger/secici genisligi tuketse bile baslik hece hece kirilmaz.
    minWidth: 120,
  },
  // Buyuk sistem yazisinda: etiket ustte, deger/secici altta (tam genislik).
  rowStacked: {
    flexDirection: 'column',
    alignItems: 'stretch',
    justifyContent: 'flex-start',
  },
  infoStacked: {
    flex: 0,
    minWidth: 0,
  },
  rightStacked: {
    marginLeft: MENU.icon.row + spacing.lg,
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
  texts: {
    flex: 1,
  },
  label: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  description: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
  },
  valueContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flexShrink: 1,
  },
  value: {
    flexShrink: 1,
    fontSize: 16,
    fontWeight: '600',
  },
});
