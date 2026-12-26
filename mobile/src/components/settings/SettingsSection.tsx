import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SettingsSectionProps } from './types';
import { useTheme } from '../../contexts/ThemeContext';
import { MIN_FONT_SIZE } from '../../theme/a11y';
import { getMenuColors, MENU } from '../../theme/menu';
import { spacing } from '../../theme/tokens';

/** Ayar grubu: cümle düzeninde başlık (ekran okuyucuda başlık rolü) + tek yüzeyde satırlar. */
export const SettingsSection: React.FC<SettingsSectionProps> = ({
  title,
  description,
  children,
}) => {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);

  return (
    <View style={styles.container}>
      {title ? (
        <View style={styles.header}>
          <Text style={[styles.title, { color: menu.label }]} accessibilityRole="header">
            {title}
          </Text>
          {description ? (
            <Text style={[styles.description, { color: menu.secondaryText }]}>{description}</Text>
          ) : null}
        </View>
      ) : null}
      <View
        style={[styles.card, { backgroundColor: menu.groupSurface, borderColor: menu.hairline }]}
      >
        <View style={styles.body}>{children}</View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.xl,
  },
  header: {
    paddingHorizontal: spacing.xs,
    paddingBottom: spacing.sm,
  },
  title: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
  },
  description: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
  },
  card: {
    borderRadius: MENU.radius.group,
    borderWidth: 1,
    overflow: 'hidden',
  },
  // Her satır kendi üst ayırıcısını çizer; ilk satırınki kartın kenarında gizlenir.
  body: {
    marginTop: -1,
  },
});

export default SettingsSection;
