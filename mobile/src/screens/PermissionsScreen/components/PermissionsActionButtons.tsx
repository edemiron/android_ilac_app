/**
 * PermissionsActionButtons — Devam et ve şimdilik atla ("Dolu Göz" menü dili)
 *
 * Her ikisi ortak ClinicalButton. Devam düğmesi izinler tamamlanana kadar pasif ve etiketi
 * "Lütfen izinleri verin"dir (davranış aynı); atlamak her zaman `onComplete` çağırır.
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { ClinicalButton } from '../../../components/common/ClinicalButton';
import { spacing } from '../../../theme/tokens';

interface PermissionsActionButtonsProps {
  allPermissionsGranted: boolean;
  onComplete: () => void;
  language: string;
}

export function PermissionsActionButtons({
  allPermissionsGranted,
  onComplete,
  language,
}: PermissionsActionButtonsProps) {
  const isTr = language === 'tr';

  return (
    <View style={styles.container}>
      <ClinicalButton
        title={
          allPermissionsGranted
            ? isTr
              ? 'Devam et'
              : 'Continue'
            : isTr
              ? 'Lütfen izinleri verin'
              : 'Please grant permissions'
        }
        icon="arrow-forward"
        iconPosition="right"
        variant="primary"
        fullWidth
        disabled={!allPermissionsGranted}
        onPress={onComplete}
      />

      <ClinicalButton
        title={isTr ? 'Şimdilik atla' : 'Skip for now'}
        variant="secondary"
        fullWidth
        onPress={onComplete}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.xl,
    gap: spacing.md,
  },
});
