import React from 'react';
import { View, Text, StyleSheet, useWindowDimensions } from 'react-native';
import type { ThemeColors } from '../../../contexts/ThemeContext';
import { OptionRow } from '../../../components/common/OptionRow';
import { getMenuColors, MENU } from '../../../theme/menu';

/** Adım rozeti — rozet için 12–13sp aralığı. */
const BADGE_FONT_SIZE = 13;

export interface QuizOption {
  id: string;
  icon: string;
  titleTr: string;
  titleEn: string;
  descTr: string;
  descEn: string;
}

export interface QuizStepData {
  step: number;
  totalSteps: number;
  badgeTr: string;
  badgeEn: string;
  titleTr: string;
  titleEn: string;
  subtitleTr: string;
  subtitleEn: string;
  options: QuizOption[];
}

interface OnboardingQuizStepProps {
  data: QuizStepData;
  selectedOptionId: string | null;
  onSelectOption: (optionId: string) => void;
  colors: ThemeColors;
  language: string;
}

export function OnboardingQuizStep({
  data,
  selectedOptionId,
  onSelectOption,
  colors,
  language,
}: OnboardingQuizStepProps) {
  const { width: SCREEN_WIDTH } = useWindowDimensions();
  const tr = language === 'tr';
  const menu = getMenuColors(colors);

  return (
    <View style={[styles.container, { width: SCREEN_WIDTH }]}>
      {/* Üst Rozet & İlerleme */}
      <View style={[styles.badge, { backgroundColor: menu.selectedSurface }]}>
        <Text style={[styles.badgeText, { color: menu.label }]}>
          {tr ? data.badgeTr : data.badgeEn}
        </Text>
      </View>

      {/* Soru Başlığı */}
      <Text style={[styles.title, { color: colors.text }]}>{tr ? data.titleTr : data.titleEn}</Text>

      {/* Alt Açıklama */}
      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
        {tr ? data.subtitleTr : data.subtitleEn}
      </Text>

      {/* Seçenek listesi: tek seçim, dokununca uygulanır (OptionRow = dolu göz) */}
      <View
        style={[
          styles.optionsList,
          { backgroundColor: menu.groupSurface, borderColor: menu.hairline },
        ]}
        accessibilityRole="radiogroup"
        accessibilityLabel={tr ? data.titleTr : data.titleEn}
      >
        {data.options.map(opt => (
          <OptionRow
            key={opt.id}
            label={tr ? opt.titleTr : opt.titleEn}
            description={tr ? opt.descTr : opt.descEn}
            selected={selectedOptionId === opt.id}
            onPress={() => onSelectOption(opt.id)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
    paddingBottom: 20,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 12,
  },
  badgeText: {
    fontSize: BADGE_FONT_SIZE,
    fontWeight: '700',
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    lineHeight: 32,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 24,
  },
  optionsList: {
    gap: 4,
    padding: 4,
    borderRadius: MENU.radius.group,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
