/**
 * MenuSwitch — uygulamadaki tek anahtar görünümü ("Dolu Göz" menü dili).
 *
 * Sistem Switch'i + altında "Açık/Kapalı" yazısı: durum yalnız renk ve konumla anlatılmaz.
 * Yazı görseldir; ekran okuyucu durumu `checked` üzerinden okur.
 */
import React from 'react';
import { Switch, Text, View, StyleSheet, type SwitchProps } from 'react-native';
import { useLanguage } from '../../contexts/LanguageContext';
import { useTheme } from '../../contexts/ThemeContext';
import { MIN_FONT_SIZE } from '../../theme/a11y';
import { getMenuColors, getSwitchColors } from '../../theme/menu';

export type MenuSwitchProps = Pick<
  SwitchProps,
  'onValueChange' | 'disabled' | 'accessibilityLabel' | 'accessibilityHint' | 'testID'
> & { value: boolean };

export function MenuSwitch({ value, ...rest }: MenuSwitchProps) {
  const { colors } = useTheme();
  const isTr = useLanguage().language === 'tr';
  const stateLabel = value ? (isTr ? 'Açık' : 'On') : isTr ? 'Kapalı' : 'Off';

  return (
    <View style={styles.container}>
      <Switch value={value} {...getSwitchColors(colors, value)} {...rest} />
      <Text
        style={[styles.state, { color: getMenuColors(colors).secondaryText }]}
        maxFontSizeMultiplier={1.3}
        importantForAccessibility="no"
        accessibilityElementsHidden
      >
        {stateLabel}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    minWidth: 52,
    flexShrink: 0,
  },
  state: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 18,
    fontWeight: '500',
  },
});
