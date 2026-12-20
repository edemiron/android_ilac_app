/**
 * PermissionsHeader — Ekran Üst Başlık & Açıklama
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { withAlpha, ALPHA } from '../../../utils/colors';
import type { ThemeColors } from '../../../contexts/ThemeContext';
import { touchTargetHitSlop, TARGET_TOUCH_TARGET } from '../../../theme/a11y';

interface PermissionsHeaderProps {
  colors: ThemeColors;
  language: string;
  onBack?: () => void;
}

export function PermissionsHeader({ colors, language, onBack }: PermissionsHeaderProps) {
  return (
    <View style={styles.header}>
      {onBack && (
        <TouchableOpacity
          style={[styles.backButton, { backgroundColor: colors.card }]}
          onPress={onBack}
          hitSlop={touchTargetHitSlop(38, TARGET_TOUCH_TARGET)}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Geri Dön"
        >
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </TouchableOpacity>
      )}

      <View
        style={[styles.iconContainer, { backgroundColor: withAlpha(colors.primary, ALPHA.fill) }]}
      >
        <Ionicons name="notifications" size={48} color={colors.primary} />
      </View>
      <Text style={[styles.title, { color: colors.text }]}>
        {language === 'tr' ? 'İzinler Gerekli' : 'Permissions Required'}
      </Text>
      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
        {language === 'tr'
          ? 'İlaç hatırlatmalarının düzgün çalışması için aşağıdaki izinlere ihtiyacımız var.'
          : 'We need the following permissions for medication reminders to work properly.'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    marginBottom: 32,
    position: 'relative',
    width: '100%',
  },
  backButton: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
  },
});
