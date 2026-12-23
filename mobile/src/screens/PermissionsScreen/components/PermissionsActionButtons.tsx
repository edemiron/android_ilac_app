/**
 * PermissionsActionButtons — Devam Et ve Şimdilik Atla Butonları
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import type { ThemeColors } from '../../../contexts/ThemeContext';
import { MIN_TOUCH_TARGET } from '../../../theme/a11y';
import { pickOnColor } from '../../../theme/contrast';

interface PermissionsActionButtonsProps {
  allPermissionsGranted: boolean;
  onComplete: () => void;
  colors: ThemeColors;
  language: string;
}

export function PermissionsActionButtons({
  allPermissionsGranted,
  onComplete,
  colors,
  language,
}: PermissionsActionButtonsProps) {
  // Etkinken colors.primary, pasifken colors.textMuted dolgusu: yazı/ikon dolguya göre seçilir.
  const onButton = allPermissionsGranted ? colors.textOnPrimary : pickOnColor(colors.textMuted);

  return (
    <View style={styles.container}>
      {/* Continue Button */}
      <TouchableOpacity
        style={[
          styles.continueButton,
          {
            backgroundColor: allPermissionsGranted ? colors.primary : colors.textMuted,
          },
        ]}
        onPress={onComplete}
        disabled={!allPermissionsGranted}
        activeOpacity={0.8}
      >
        <Text style={[styles.continueButtonText, { color: onButton }]}>
          {allPermissionsGranted
            ? language === 'tr'
              ? 'Devam Et'
              : 'Continue'
            : language === 'tr'
              ? 'Lütfen izinleri verin'
              : 'Please grant permissions'}
        </Text>
        <Ionicons name="arrow-forward" size={20} color={onButton} />
      </TouchableOpacity>

      {/* Skip Option */}
      <TouchableOpacity style={styles.skipButton} onPress={onComplete} activeOpacity={0.7}>
        <Text style={[styles.skipButtonText, { color: colors.textMuted }]}>
          {language === 'tr' ? 'Şimdilik Atla' : 'Skip for now'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 8,
  },
  continueButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    minHeight: 52,
    borderRadius: 12,
    marginBottom: 12,
  },
  continueButtonText: {
    fontSize: 17,
    fontWeight: '600',
    flexShrink: 1,
    textAlign: 'center',
    marginRight: 8,
  },
  skipButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: MIN_TOUCH_TARGET,
    padding: 12,
  },
  skipButtonText: {
    fontSize: 15,
  },
});
