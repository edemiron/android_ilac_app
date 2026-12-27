/**
 * AccentColorRow — vurgu rengi seçimi. Renk örnekleri görünür kalır; seçili olan "dolu göz"
 * çipidir ve her rengin adı yazılıdır (renk tek başına ayırt edici değildir).
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Chip } from '../common/Chip';
import { SettingIcon } from './SettingIcon';
import { useTheme } from '../../contexts/ThemeContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useUserProfile } from '../../hooks/useUserProfile';
import { getMenuColors, MENU } from '../../theme/menu';
import { spacing } from '../../theme/tokens';
import { ACCENT_LIST, AccentId } from '../../theme/palettes';

export function AccentColorRow() {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  const { language } = useLanguage();
  const { profile, setAccentColor } = useUserProfile();
  const isTr = language === 'tr';
  const title = isTr ? 'Vurgu rengi' : 'Accent color';

  return (
    <View style={[styles.row, { borderTopColor: menu.hairline }]}>
      <View style={styles.header}>
        <SettingIcon name="color-palette" />
        <Text style={[styles.label, { color: menu.label }]}>{title}</Text>
      </View>
      <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={title}>
        {ACCENT_LIST.map(palette => (
          <Chip
            key={palette.id}
            role="radio"
            label={isTr ? palette.nameTr : palette.nameEn}
            selected={profile.accentColor === palette.id}
            // Seçim titreşimini çip kendisi verir.
            onPress={() => setAccentColor(palette.id as AccentId)}
            icon={
              <View
                style={[
                  styles.swatch,
                  { backgroundColor: palette.preview, borderColor: menu.hairline },
                ]}
              />
            }
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    gap: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  label: {
    flex: 1,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  // Renk örneği: ilaç rengi örnekleri gibi veri rengidir, tema rengi değil.
  swatch: {
    width: MENU.eye.sm,
    height: MENU.eye.sm,
    borderRadius: MENU.eye.sm / 2,
    borderWidth: 1,
  },
});
