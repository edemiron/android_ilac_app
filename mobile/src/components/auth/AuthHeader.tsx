/**
 * AuthHeader — Giriş / Kayıt Ekranları Üst Başlık & Logo
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import type { ThemeColors } from '../../contexts/ThemeContext';
import { HeaderIconButton } from '../common/HeaderIconButton';

interface AuthHeaderProps {
  title: string;
  subtitle: string;
  colors: ThemeColors;
  showBack?: boolean;
  onBack?: () => void;
  /** Geri düğmesinin ekran okuyucu etiketi. */
  backLabel?: string;
}

/**
 * Ortalı logo + büyük başlık bu ekrana özgüdür (ScreenHeader sola yaslı satır başlığıdır); geri
 * düğmesi ortak HeaderIconButton'dır.
 */
export function AuthHeader({
  title,
  subtitle,
  colors,
  showBack,
  onBack,
  backLabel = 'Geri',
}: AuthHeaderProps) {
  return (
    <View style={styles.header}>
      {showBack && onBack && (
        <HeaderIconButton
          icon="chevron-back"
          onPress={onBack}
          accessibilityLabel={backLabel}
          style={styles.backButton}
        />
      )}
      <Text style={styles.logo}>💊</Text>
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{subtitle}</Text>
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
    zIndex: 10,
  },
  logo: {
    fontSize: 56,
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    textAlign: 'center',
    paddingHorizontal: 20,
    lineHeight: 20,
  },
});
