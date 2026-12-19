/**
 * InteractionSummaryCard — İlaç Etkileşimi Özet Durum Kartı
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import type { ThemeColors } from '../../../contexts/ThemeContext';
import type { InteractionCheckResult } from '../../../services/drugInteraction';
import type { TranslationKey } from '../../../contexts/LanguageContext';
import { resolveInteractionSummary } from '../interactionSummary';

interface InteractionSummaryCardProps {
  result: InteractionCheckResult;
  colors: ThemeColors;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
}

export function InteractionSummaryCard({ result, colors, t }: InteractionSummaryCardProps) {
  const summary = resolveInteractionSummary(result);
  const toneColor =
    summary.tone === 'danger'
      ? colors.error
      : summary.tone === 'safe'
        ? colors.success
        : colors.warning;

  return (
    <View
      style={[
        styles.summaryCard,
        {
          backgroundColor: toneColor + '15',
          borderColor: toneColor + '30',
        },
      ]}
    >
      <Text style={styles.summaryIcon}>{summary.icon}</Text>
      <Text
        style={[
          styles.summaryText,
          { color: summary.tone === 'caution' ? colors.text : toneColor },
        ]}
      >
        {summary.messageKey === 'interaction_found'
          ? t('interaction_found', { count: result.interactions?.length || 0 })
          : t(summary.messageKey)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 20,
  },
  summaryIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  summaryText: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
});
