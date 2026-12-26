/**
 * TtsSpeechRateCard — Konuşma hızı ("Dolu Göz" menü dili)
 *
 * Üç kısa değer: ortak Chip, tek seçim (`radio`). Seçili hızın açıklaması şimdiki değer olarak
 * çiplerin altında yazar (emoji ve ikinci satırlı büyük düğmeler kalktı).
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Chip } from '../../../components/common/Chip';
import { SettingsSection } from '../../../components/settings/SettingsSection';
import { useTheme } from '../../../contexts/ThemeContext';
import { MIN_FONT_SIZE } from '../../../theme/a11y';
import { getMenuColors } from '../../../theme/menu';
import { spacing } from '../../../theme/tokens';

interface TtsSpeechRateCardProps {
  ttsSpeechRate: number;
  onSelectSpeechRate: (rate: number) => void;
  language: string;
}

interface SpeechRateOption {
  key: string;
  rate: number;
  labelTr: string;
  labelEn: string;
  subTr: string;
  subEn: string;
}

const SPEED_OPTIONS: SpeechRateOption[] = [
  {
    key: 'slow',
    rate: 0.85,
    labelTr: 'Sakin',
    labelEn: 'Calm',
    subTr: '0.85x, yaşlı dostu',
    subEn: '0.85x, senior-friendly',
  },
  {
    key: 'normal',
    rate: 1.0,
    labelTr: 'Normal',
    labelEn: 'Normal',
    subTr: '1.0x, standart akış',
    subEn: '1.0x, default pace',
  },
  {
    key: 'fast',
    rate: 1.15,
    labelTr: 'Akıcı',
    labelEn: 'Fluent',
    subTr: '1.15x, hızlı akış',
    subEn: '1.15x, swift pace',
  },
];

export function TtsSpeechRateCard({
  ttsSpeechRate,
  onSelectSpeechRate,
  language,
}: TtsSpeechRateCardProps) {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  const isTr = language === 'tr';

  // En yakın seçenek (0.12 eşiği): kayıtlı hız tam değilse de TEK bir çip seçili görünür
  // (radio grubunda iki çip aynı anda seçili olmaz).
  const current = SPEED_OPTIONS.reduce<SpeechRateOption | undefined>((best, option) => {
    const distance = Math.abs(ttsSpeechRate - option.rate);
    if (distance >= 0.12) return best;
    return !best || distance < Math.abs(ttsSpeechRate - best.rate) ? option : best;
  }, undefined);

  return (
    <SettingsSection
      title={isTr ? 'Konuşma hızı' : 'Speech speed'}
      description={
        isTr
          ? 'Alarm duyurusunun okunma temposunu belirleyin'
          : 'Set the speaking pace for alarm announcements'
      }
    >
      <View style={styles.body}>
        <View
          style={styles.chips}
          accessibilityRole="radiogroup"
          accessibilityLabel={isTr ? 'Konuşma hızı' : 'Speech speed'}
        >
          {SPEED_OPTIONS.map(option => (
            <Chip
              key={option.key}
              label={isTr ? option.labelTr : option.labelEn}
              role="radio"
              selected={current?.key === option.key}
              onPress={() => onSelectSpeechRate(option.rate)}
            />
          ))}
        </View>
        {current ? (
          <Text style={[styles.current, { color: menu.secondaryText }]}>
            {isTr ? current.subTr : current.subEn}
          </Text>
        ) : null}
      </View>
    </SettingsSection>
  );
}

const styles = StyleSheet.create({
  body: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  current: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
  },
});
