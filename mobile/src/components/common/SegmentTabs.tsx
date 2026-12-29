/**
 * SegmentTabs — aynı ekranda 2-4 görünüm arasında geçiş ("Dolu Göz" menü dili).
 *
 * Yuvarlak yatak içinde dilimler; seçili dilim `primaryLight` zemin + dolu göz + kalın
 * etiket alır. Öğenin ikonu varsa göz o ikonu taşır, yoksa tik. Dönem/filtre gibi küçük
 * seçimler için `Chip` kullanılır; aynı ekranda iki segment üst üste konmaz.
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { spacing } from '../../theme/tokens';
import { TARGET_TOUCH_TARGET } from '../../theme/a11y';
import { useLargeFontScale } from '../../hooks/useLargeFontScale';
import { getMenuColors } from '../../theme/menu';
import { SelectionEye } from './SelectionEye';

export interface SegmentTabItem<T extends string = string> {
  key: T;
  label: string;
  icon?: string;
  count?: number;
  /** Görünen etiket kısaysa ekran okuyucuya tam ad. */
  accessibilityLabel?: string;
}

export interface SegmentTabsProps<T extends string = string> {
  items: SegmentTabItem<T>[];
  value: T;
  onChange: (key: T) => void;
  scrollable?: boolean;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

export function SegmentTabs<T extends string = string>({
  items,
  value,
  onChange,
  scrollable = false,
  testID,
  style,
}: SegmentTabsProps<T>) {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  const isLargeFont = useLargeFontScale();

  const inner = (
    <View
      style={[styles.tray, { backgroundColor: menu.tray }, style]}
      testID={testID}
      accessibilityRole="tablist"
    >
      {items.map(item => {
        const isActive = item.key === value;
        return (
          <TouchableOpacity
            key={item.key}
            onPress={() => onChange(item.key)}
            activeOpacity={0.7}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            // Etiket alt metnin yerine okunur; sayı eklenmezse ekran okuyucu onu hiç söylemez.
            accessibilityLabel={
              item.accessibilityLabel ??
              (item.count !== undefined ? `${item.label}, ${item.count}` : item.label)
            }
            style={[
              styles.slice,
              !scrollable && (isLargeFont ? styles.sliceFit : styles.sliceFill),
              isActive && { backgroundColor: menu.selectedSurface },
            ]}
          >
            {isActive || item.icon ? (
              <SelectionEye selected={isActive} icon={item.icon} hideRing />
            ) : null}
            <Text
              style={[
                styles.label,
                { color: isActive ? menu.label : menu.secondaryText },
                isActive && styles.labelActive,
              ]}
              numberOfLines={scrollable ? 1 : 2}
            >
              {item.label}
              {item.count !== undefined && ` (${item.count})`}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );

  if (scrollable) {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollableContent}
      >
        {inner}
      </ScrollView>
    );
  }

  return inner;
}

const TRAY_PADDING = 4;

const styles = StyleSheet.create({
  tray: {
    flexDirection: 'row',
    padding: TRAY_PADDING,
    // Tek satırda tam yuvarlak, iki satırlık etikette yumuşak köşe.
    borderRadius: TARGET_TOUCH_TARGET / 2 + TRAY_PADDING,
  },
  slice: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: TARGET_TOUCH_TARGET / 2,
    minHeight: TARGET_TOUCH_TARGET,
  },
  sliceFill: {
    flex: 1,
  },
  // Büyük yazıda dilim yazısı kadar yer alır: eşit dilimde "Rapor" son harfinden bölünüyordu.
  sliceFit: {
    flexGrow: 1,
    flexShrink: 1,
  },
  label: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '500',
    flexShrink: 1,
    textAlign: 'center',
  },
  labelActive: {
    fontWeight: '700',
  },
  scrollableContent: {
    paddingHorizontal: spacing.lg,
  },
});
