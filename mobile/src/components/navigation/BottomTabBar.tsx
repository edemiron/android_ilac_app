/**
 * BottomTabBar — ana gezinme ("Kutu" tasarımı).
 *
 * Etkin sekmenin ikonu 56x32 dolu gözün içindedir, etiketi kalındır. Ortadaki "Ekle" bir
 * sekme değil eylemdir: köşeli, çerçeveli kutudur; dolu göz yalnız etkin sekmede olur.
 */
import React from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useLanguage } from '../../contexts/LanguageContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useHaptics } from '../../hooks/useHaptics';
import { getMenuColors, MENU } from '../../theme/menu';
import { spacing } from '../../theme/tokens';

// Alt sekme etiketleri tek satira kilitlenir: %200 yazi olceginde "Takvim" ile "Ayarlar"
// birbirine yapisip iki satira tasmasin. Etiket zaten accessibilityLabel olarak okundugu
// icin yazi buyutme tavani TalkBack bilgisini azaltmaz; sigmazsa kucultulur.
const TAB_LABEL_TEXT_PROPS = {
  numberOfLines: 1,
  maxFontSizeMultiplier: 1.3,
  adjustsFontSizeToFit: true,
  minimumFontScale: 0.75,
  ellipsizeMode: 'clip',
} as const;

const TAB_LABEL_FONT_SIZE = 12;

interface TabItem {
  route: 'Home' | 'Medicines' | 'Statistics' | 'Settings';
  tr: string;
  en: string;
  icon: string;
}

const LEFT_TABS: TabItem[] = [
  // Dört gözlü kutu: Bugün ekranının kendisi.
  { route: 'Home', tr: 'Bugün', en: 'Today', icon: 'grid' },
  { route: 'Medicines', tr: 'İlaçlarım', en: 'Medicines', icon: 'medical' },
];
const RIGHT_TABS: TabItem[] = [
  { route: 'Statistics', tr: 'Takvim', en: 'Calendar', icon: 'calendar' },
  { route: 'Settings', tr: 'Ayarlar', en: 'Settings', icon: 'settings' },
];

export type BottomTabBarNavigationProps = Pick<BottomTabBarProps, 'state' | 'navigation'>;

export function BottomTabBar({ state, navigation }: BottomTabBarNavigationProps) {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  const { language } = useLanguage();
  const haptics = useHaptics();
  const insets = useSafeAreaInsets();
  const isTr = language === 'tr';
  const focusedRoute = state.routes[state.index]?.name;

  // Samsung One UI görev çubuğu / 3 düğmeli gezinme için güvenli alan boşluğu.
  const bottomInset = Math.max(insets.bottom, Platform.OS === 'ios' ? 24 : 10);

  const renderTab = (tab: TabItem) => {
    const focused = tab.route === focusedRoute;
    const label = isTr ? tab.tr : tab.en;
    return (
      <TouchableOpacity
        key={tab.route}
        style={styles.item}
        onPress={() => {
          haptics.trigger('selection');
          navigation.navigate(tab.route);
        }}
        activeOpacity={0.7}
        accessibilityRole="tab"
        accessibilityLabel={label}
        accessibilityState={{ selected: focused }}
      >
        {/* collapsable: zeminsizken düzleştirilen görünüm, dolunca köşe yarıçapını kaybediyor. */}
        <View
          collapsable={false}
          style={[styles.eye, focused && { backgroundColor: menu.eyeFill }]}
        >
          <Ionicons
            name={(focused ? tab.icon : `${tab.icon}-outline`) as never}
            size={22}
            color={focused ? menu.onEye : menu.icon}
          />
        </View>
        <Text
          style={[
            styles.label,
            { color: focused ? menu.label : menu.secondaryText },
            focused && styles.labelFocused,
          ]}
          {...TAB_LABEL_TEXT_PROPS}
        >
          {label}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: menu.groupSurface,
          borderTopColor: menu.hairline,
          paddingBottom: bottomInset,
        },
      ]}
    >
      {LEFT_TABS.map(renderTab)}
      <TouchableOpacity
        style={styles.item}
        onPress={() => {
          haptics.trigger('medium');
          navigation.navigate('AddMedicine');
        }}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel={isTr ? 'İlaç ekle' : 'Add medicine'}
      >
        <View style={[styles.addBox, { borderColor: colors.primaryText }]}>
          <Ionicons name="add" size={28} color={colors.primaryText} />
        </View>
        <Text style={[styles.label, { color: menu.secondaryText }]} {...TAB_LABEL_TEXT_PROPS}>
          {isTr ? 'Ekle' : 'Add'}
        </Text>
      </TouchableOpacity>
      {RIGHT_TABS.map(renderTab)}
    </View>
  );
}

const ADD_BOX_HEIGHT = 40;

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingTop: spacing.md,
    paddingHorizontal: spacing.xs,
    borderTopWidth: 1,
  },
  item: {
    flex: 1,
    minWidth: 0,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 3,
    paddingBottom: spacing.xxs,
  },
  eye: {
    width: MENU.eye.tabWidth,
    height: MENU.eye.tabHeight,
    borderRadius: MENU.eye.tabHeight / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBox: {
    width: 52,
    height: ADD_BOX_HEIGHT,
    borderRadius: MENU.radius.action,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    // Kutu gözden 8dp yüksek; etiket diğer sekmelerle aynı hizada kalır.
    marginTop: MENU.eye.tabHeight - ADD_BOX_HEIGHT,
  },
  label: {
    fontSize: TAB_LABEL_FONT_SIZE,
    fontWeight: '500',
    textAlign: 'center',
    includeFontPadding: false,
  },
  labelFocused: {
    fontWeight: '700',
  },
});
