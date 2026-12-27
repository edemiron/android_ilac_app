/**
 * PermissionsInfoBox — Bilgilendirme notu ("Dolu Göz" menü dili)
 *
 * Renkli kutu yok: tek tonlu ikon ve ikincil renkte yazı.
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../../../contexts/ThemeContext';
import { MIN_FONT_SIZE } from '../../../theme/a11y';
import { getMenuColors, MENU } from '../../../theme/menu';
import { spacing } from '../../../theme/tokens';

interface PermissionsInfoBoxProps {
  language: string;
}

export function PermissionsInfoBox({ language }: PermissionsInfoBoxProps) {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);

  return (
    <View style={styles.infoBox}>
      <Ionicons name="information-circle-outline" size={MENU.icon.row} color={menu.icon} />
      <Text style={[styles.infoText, { color: menu.secondaryText }]}>
        {language === 'tr'
          ? 'Bu izinler sadece ilaç hatırlatmaları için kullanılır. Verileriniz güvende.'
          : 'These permissions are only used for medication reminders. Your data is safe.'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    gap: spacing.md,
  },
  infoText: {
    flex: 1,
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
  },
});
