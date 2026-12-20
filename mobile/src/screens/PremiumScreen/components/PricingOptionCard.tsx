/**
 * PricingOptionCard — Yıllık / Aylık Fiyat Paketi Seçim Kartı
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import type { ThemeColors } from '../../../contexts/ThemeContext';
import type { BillingPeriod } from '../hooks/usePremiumController';
import { MIN_FONT_SIZE } from '../../../theme/a11y';
import { pickOnColor } from '../../../theme/contrast';
import { useLargeFontScale } from '../../../hooks/useLargeFontScale';

/** "En popüler" rozeti zemini: Emerald 700; beyaz yazıyla 5,48:1 (eski #10B981: 2,54:1). */
const LIFETIME_BADGE_BG = '#047857';
/** Yazı rengi zeminden hesaplanır (pickOnColor): Emerald 700 üstünde beyaz seçilir. */
const LIFETIME_BADGE_TEXT = pickOnColor(LIFETIME_BADGE_BG);
/** Büyük harfli kısa rozet yazısı: 12sp altına inmez. */
const BADGE_FONT_SIZE = 12;
/** Rozet yazısı en fazla 1.5x büyür (12sp -> 18sp); kart başlığını ezmesin. */
const BADGE_MAX_FONT_SIZE_MULTIPLIER = 1.5;

interface PricingOptionCardProps {
  period: BillingPeriod;
  isSelected: boolean;
  onSelect: () => void;
  price: string;
  savingsPercentage?: number;
  pricePerMonth?: string;
  colors: ThemeColors;
  language: string;
}

export function PricingOptionCard({
  period,
  isSelected,
  onSelect,
  price,
  savingsPercentage,
  pricePerMonth,
  colors,
  language,
}: PricingOptionCardProps) {
  const isYearly = period === 'yearly';
  const isLifetime = period === 'lifetime';
  const isTr = language === 'tr';
  // Büyük yazıda rozet köşeye sabitlenemez (satır yüksekliği büyüyüp başlığa biner):
  // akışa alınır ve kartın üstünde ayrı satır olur. Normal yazıda görünüm aynı kalır.
  const largeFont = useLargeFontScale();
  const badgeStyle = largeFont ? styles.savingsBadgeInFlow : styles.savingsBadge;

  const planLabel = isLifetime
    ? isTr
      ? 'Ömür Boyu'
      : 'Lifetime Access'
    : isYearly
      ? isTr
        ? 'Yıllık'
        : 'Yearly'
      : isTr
        ? 'Aylık'
        : 'Monthly';
  const periodSuffix = isLifetime
    ? isTr
      ? ' / tek sefer'
      : ' / one-time'
    : `/${isYearly ? (isTr ? 'yıl' : 'year') : isTr ? 'ay' : 'month'}`;
  const accessibilityLabel = `${planLabel}, ${price}${periodSuffix}${pricePerMonth ? `, ${pricePerMonth}` : ''}`;

  return (
    <TouchableOpacity
      style={[
        styles.pricingOption,
        {
          backgroundColor: colors.card,
          borderColor: isSelected ? colors.primary : colors.inputBorder,
          borderWidth: isSelected ? 2 : 1,
        },
      ]}
      onPress={onSelect}
      activeOpacity={0.8}
      accessibilityRole="radio"
      accessibilityState={{ checked: isSelected }}
      accessibilityLabel={accessibilityLabel}
    >
      {isLifetime && (
        <View style={[badgeStyle, { backgroundColor: LIFETIME_BADGE_BG }]}>
          <Text
            style={[
              styles.savingsBadgeText,
              largeFont && styles.savingsBadgeTextInFlow,
              { color: LIFETIME_BADGE_TEXT },
            ]}
            maxFontSizeMultiplier={BADGE_MAX_FONT_SIZE_MULTIPLIER}
          >
            {language === 'tr' ? '⭐ EN POPÜLER — TEK SEFERLİK' : '⭐ BEST VALUE — ONE-TIME'}
          </Text>
        </View>
      )}

      {isYearly && savingsPercentage && (
        <View style={[badgeStyle, { backgroundColor: colors.primary }]}>
          <Text
            style={[
              styles.savingsBadgeText,
              largeFont && styles.savingsBadgeTextInFlow,
              { color: colors.textOnPrimary },
            ]}
            maxFontSizeMultiplier={BADGE_MAX_FONT_SIZE_MULTIPLIER}
          >
            %{savingsPercentage} {language === 'tr' ? 'TASARRUF' : 'SAVE'}
          </Text>
        </View>
      )}

      <View style={styles.pricingRow}>
        <View style={styles.pricingContent}>
          <Text style={[styles.pricingLabel, { color: colors.text }]}>{planLabel}</Text>
          <View style={styles.priceRow}>
            <Text style={[styles.price, { color: colors.primaryText }]}>{price}</Text>
            <Text style={[styles.pricePeriod, { color: colors.textSecondary }]}>
              {periodSuffix}
            </Text>
          </View>
          {pricePerMonth && (
            <Text style={[styles.pricePerMonth, { color: colors.textMuted }]}>{pricePerMonth}</Text>
          )}
          {isLifetime && (
            <Text style={[styles.pricePerMonth, { color: colors.textMuted }]}>
              {language === 'tr'
                ? 'Abonelik yok, sonsuza dek kullanım'
                : 'No subscription, forever yours'}
            </Text>
          )}
        </View>

        {isSelected && (
          <View
            style={[styles.selectedIndicator, { backgroundColor: colors.primary }]}
            importantForAccessibility="no-hide-descendants"
          >
            <Text style={[styles.selectedIndicatorText, { color: colors.textOnPrimary }]}>✓</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  pricingOption: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    // Rozet (akışta ya da köşede) kartın üstünde; içerik satırı altında.
    position: 'relative',
    overflow: 'hidden',
  },
  pricingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  savingsBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderBottomLeftRadius: 12,
  },
  // Büyük yazı: rozet akışta, kart genişliğinde ayrı satır.
  savingsBadgeInFlow: {
    alignSelf: 'stretch',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginBottom: 12,
  },
  savingsBadgeTextInFlow: {
    textAlign: 'center',
  },
  savingsBadgeText: {
    fontSize: BADGE_FONT_SIZE,
    fontWeight: 'bold',
  },
  pricingContent: {
    flex: 1,
  },
  pricingLabel: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  price: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  pricePeriod: {
    fontSize: 14,
    marginLeft: 4,
  },
  pricePerMonth: {
    fontSize: MIN_FONT_SIZE,
    marginTop: 4,
  },
  selectedIndicator: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectedIndicatorText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
});
