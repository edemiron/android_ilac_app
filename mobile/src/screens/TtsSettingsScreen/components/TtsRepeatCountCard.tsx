/**
 * TtsRepeatCountCard — Tekrar sayısı ("Dolu Göz" menü dili)
 *
 * Üç kısa değer: ortak Chip, tek seçim (`radio`). Seçili sayının açıklaması çiplerin altında yazar.
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Chip } from '../../../components/common/Chip';
import { SettingsSection } from '../../../components/settings/SettingsSection';
import { useTheme } from '../../../contexts/ThemeContext';
import { MIN_FONT_SIZE } from '../../../theme/a11y';
import { getMenuColors } from '../../../theme/menu';
import { spacing } from '../../../theme/tokens';

interface TtsRepeatCountCardProps {
  ttsRepeatCount: number;
  onSelectRepeatCount: (count: number) => void;
  language: string;
}

const REPEAT_OPTIONS = [
  { count: 1, labelTr: '1 kez', labelEn: '1 time', subTr: 'Tek okuma', subEn: 'Once' },
  { count: 2, labelTr: '2 kez', labelEn: '2 times', subTr: 'Aralıklı', subEn: 'Twice' },
  { count: 3, labelTr: '3 kez', labelEn: '3 times', subTr: 'Garanti', subEn: 'Thrice' },
];

export function TtsRepeatCountCard({
  ttsRepeatCount,
  onSelectRepeatCount,
  language,
}: TtsRepeatCountCardProps) {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  const isTr = language === 'tr';
  const current = REPEAT_OPTIONS.find(option => option.count === ttsRepeatCount);

  return (
    <SettingsSection
      title={isTr ? 'Tekrar sayısı' : 'Repeat count'}
      description={
        isTr
          ? 'Alarm kapanana kadar duyurunun kaç kez tekrarlanacağı'
          : 'How many times the announcement repeats'
      }
    >
      <View style={styles.body}>
        <View
          style={styles.chips}
          accessibilityRole="radiogroup"
          accessibilityLabel={isTr ? 'Tekrar sayısı' : 'Repeat count'}
        >
          {REPEAT_OPTIONS.map(option => (
            <Chip
              key={option.count}
              label={isTr ? option.labelTr : option.labelEn}
              role="radio"
              selected={ttsRepeatCount === option.count}
              onPress={() => onSelectRepeatCount(option.count)}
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
