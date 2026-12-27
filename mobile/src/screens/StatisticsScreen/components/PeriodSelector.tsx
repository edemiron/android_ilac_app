/**
 * PeriodSelector — Haftalık / Aylık dönem seçimi.
 *
 * Dönem seçici çiptir (tek seçimde radio): sekme anahtarı ekranda zaten segment olduğundan
 * ikinci bir segment üst üste konmaz.
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Chip } from '../../../components/common/Chip';
import type { Period } from '../helpers';
import type { TranslationKey } from '../../../contexts/LanguageContext';

interface PeriodSelectorProps {
  selectedPeriod: Period;
  onSelectPeriod: (period: Period) => void;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
}

export function PeriodSelector({ selectedPeriod, onSelectPeriod, t }: PeriodSelectorProps) {
  return (
    <View style={styles.periodSelector} accessibilityRole="radiogroup">
      <Chip
        label={t('stats_weekly')}
        selected={selectedPeriod === 'weekly'}
        onPress={() => onSelectPeriod('weekly')}
        role="radio"
      />
      <Chip
        label={t('stats_monthly')}
        selected={selectedPeriod === 'monthly'}
        onPress={() => onSelectPeriod('monthly')}
        role="radio"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  periodSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 16,
    paddingTop: 12,
    gap: 8,
  },
});
