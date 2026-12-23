/**
 * PeriodSelector — Haftalık / Aylık dönem seçim bileşeni
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { withAlpha, ALPHA } from '../../../utils/colors';
import { primaryInkOnTint } from '../../../theme/primaryTint';
import type { Period } from '../helpers';
import type { ThemeColors } from '../../../contexts/ThemeContext';
import type { TranslationKey } from '../../../contexts/LanguageContext';

interface PeriodSelectorProps {
  selectedPeriod: Period;
  onSelectPeriod: (period: Period) => void;
  colors: ThemeColors;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
}

export function PeriodSelector({ selectedPeriod, onSelectPeriod, colors, t }: PeriodSelectorProps) {
  // Seçili düğme: primary tonlu zeminde yazı AA (4,5:1) olacak şekilde türetilir.
  const activeInk = primaryInkOnTint(colors, ALPHA.wash, colors.background, colors.card);
  return (
    <View style={styles.periodSelector} accessibilityRole="radiogroup">
      <TouchableOpacity
        style={[
          styles.periodButton,
          {
            backgroundColor:
              selectedPeriod === 'weekly' ? withAlpha(colors.primary, ALPHA.wash) : 'transparent',
          },
          selectedPeriod === 'weekly' && { borderColor: colors.primary, borderWidth: 1 },
        ]}
        onPress={() => onSelectPeriod('weekly')}
        accessibilityRole="radio"
        accessibilityState={{ checked: selectedPeriod === 'weekly' }}
        accessibilityLabel={t('stats_weekly')}
      >
        <Ionicons
          name="calendar-outline"
          size={18}
          color={selectedPeriod === 'weekly' ? colors.primary : colors.textMuted}
        />
        <Text
          style={[
            styles.periodButtonText,
            { color: selectedPeriod === 'weekly' ? activeInk : colors.textSecondary },
          ]}
          numberOfLines={1}
          maxFontSizeMultiplier={1.6}
        >
          {t('stats_weekly')}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[
          styles.periodButton,
          {
            backgroundColor:
              selectedPeriod === 'monthly' ? withAlpha(colors.primary, ALPHA.wash) : 'transparent',
          },
          selectedPeriod === 'monthly' && { borderColor: colors.primary, borderWidth: 1 },
        ]}
        onPress={() => onSelectPeriod('monthly')}
        accessibilityRole="radio"
        accessibilityState={{ checked: selectedPeriod === 'monthly' }}
        accessibilityLabel={t('stats_monthly')}
      >
        <Ionicons
          name="calendar"
          size={18}
          color={selectedPeriod === 'monthly' ? colors.primary : colors.textMuted}
        />
        <Text
          style={[
            styles.periodButtonText,
            { color: selectedPeriod === 'monthly' ? activeInk : colors.textSecondary },
          ]}
          numberOfLines={1}
          maxFontSizeMultiplier={1.6}
        >
          {t('stats_monthly')}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  periodSelector: {
    flexDirection: 'row',
    padding: 16,
    paddingTop: 12,
    gap: 12,
  },
  periodButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
  },
  periodButtonText: {
    fontSize: 14,
    fontWeight: '600',
    flexShrink: 1,
  },
});
