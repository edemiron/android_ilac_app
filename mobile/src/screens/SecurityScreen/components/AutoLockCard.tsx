/**
 * AutoLockCard — Otomatik kilit zaman aşımı seçimi ("Dolu Göz" menü dili)
 *
 * Beş seçenek kısa değerdir: ortak Chip, tek seçim (`radio`) ve `radiogroup`. Seçenekler dar
 * ekranda alt satıra sarar; segment gibi sıkışmaz.
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Chip } from '../../../components/common/Chip';
import { SettingsSection } from '../../../components/settings/SettingsSection';
import { spacing } from '../../../theme/tokens';

interface AutoLockCardProps {
  lockTimeout: number;
  onSelectTimeout: (timeout: number) => void;
  language: string;
}

const TIMEOUT_OPTIONS = [0, 1, 5, 15, 30];

export function AutoLockCard({ lockTimeout, onSelectTimeout, language }: AutoLockCardProps) {
  const isTr = language === 'tr';

  return (
    <SettingsSection
      title={isTr ? 'Otomatik kilit zaman aşımı' : 'Auto-lock timeout'}
      description={
        isTr
          ? 'Uygulama arka planda kaldığında ne kadar süre sonra kilitlensin'
          : 'Lock after app remains in background for'
      }
    >
      <View
        style={styles.chips}
        accessibilityRole="radiogroup"
        accessibilityLabel={isTr ? 'Otomatik kilit zaman aşımı' : 'Auto-lock timeout'}
      >
        {TIMEOUT_OPTIONS.map(minutes => {
          const label =
            minutes === 0 ? (isTr ? 'Hemen' : 'Now') : `${minutes} ${isTr ? 'dk' : 'min'}`;
          const spoken =
            minutes === 0
              ? label
              : `${minutes} ${isTr ? 'dakika' : minutes === 1 ? 'minute' : 'minutes'}`;

          return (
            <Chip
              key={minutes}
              label={label}
              accessibilityLabel={spoken}
              role="radio"
              selected={lockTimeout === minutes}
              onPress={() => onSelectTimeout(minutes)}
            />
          );
        })}
      </View>
    </SettingsSection>
  );
}

const styles = StyleSheet.create({
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    padding: spacing.lg,
  },
});
