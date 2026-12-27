/**
 * PremiumActionButtons — Satın Al, Geri Yükle ve Şartlar Bildirimi
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import type { ThemeColors } from '../../../contexts/ThemeContext';
import { ClinicalButton } from '../../../components/common/ClinicalButton';
import { MIN_FONT_SIZE } from '../../../theme/a11y';

interface PremiumActionButtonsProps {
  isLoading: boolean;
  onPurchase: () => void;
  onRestore: () => void;
  colors: ThemeColors;
  language: string;
}

export function PremiumActionButtons({
  isLoading,
  onPurchase,
  onRestore,
  colors,
  language,
}: PremiumActionButtonsProps) {
  return (
    <View style={styles.container}>
      {/* Satın al: tek birincil eylem */}
      <ClinicalButton
        title={language === 'tr' ? "Premium'a geç" : 'Go Premium'}
        size="lg"
        fullWidth
        loading={isLoading}
        onPress={onPurchase}
        style={styles.purchaseButton}
      />

      {/* Satın alımları geri yükle: ikincil eylem */}
      <ClinicalButton
        title={language === 'tr' ? 'Satın alımları geri yükle' : 'Restore purchases'}
        variant="secondary"
        fullWidth
        onPress={onRestore}
      />

      {/* Şartlar */}
      <Text style={[styles.terms, { color: colors.textMuted }]}>
        {language === 'tr'
          ? 'Abonelik otomatik olarak yenilenir. İstediğiniz zaman iptal edebilirsiniz.'
          : 'Subscription auto-renews. You can cancel anytime.'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
  },
  purchaseButton: {
    marginBottom: 12,
  },
  terms: {
    fontSize: MIN_FONT_SIZE,
    textAlign: 'center',
    marginTop: 16,
    paddingHorizontal: 20,
    lineHeight: 20,
  },
});
