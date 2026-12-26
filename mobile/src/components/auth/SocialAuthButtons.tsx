/**
 * SocialAuthButtons — Google ile Giriş ve Misafir Girişi Butonları
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import type { ThemeColors } from '../../contexts/ThemeContext';
import { ClinicalButton } from '../common/ClinicalButton';

interface SocialAuthButtonsProps {
  onGoogleAuth: () => void;
  onGuestLogin?: () => void;
  googleButtonText: string;
  guestButtonText?: string;
  orText: string;
  isLoading: boolean;
  colors: ThemeColors;
}

export function SocialAuthButtons({
  onGoogleAuth,
  onGuestLogin,
  googleButtonText,
  guestButtonText,
  orText,
  isLoading,
  colors,
}: SocialAuthButtonsProps) {
  return (
    <>
      <View style={styles.dividerRow}>
        <View style={[styles.dividerLine, { backgroundColor: colors.divider }]} />
        <Text style={[styles.dividerText, { color: colors.textMuted }]}>{orText}</Text>
        <View style={[styles.dividerLine, { backgroundColor: colors.divider }]} />
      </View>

      <ClinicalButton
        title={googleButtonText}
        icon="logo-google"
        variant="secondary"
        fullWidth
        onPress={onGoogleAuth}
        disabled={isLoading}
        style={styles.socialButton}
      />

      {onGuestLogin && guestButtonText && (
        <ClinicalButton
          testID="guest-login-button"
          title={guestButtonText}
          variant="secondary"
          fullWidth
          onPress={onGuestLogin}
          disabled={isLoading}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    paddingHorizontal: 16,
    fontSize: 14,
  },
  socialButton: {
    marginBottom: 12,
  },
});
