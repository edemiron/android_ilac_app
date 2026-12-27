/**
 * ConsentText — rıza metninin gövdesi. Başlık, kabuğundadır (pencere ya da tam ekran).
 */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CONSENT_TEXT_APPROVED, isPrivacyPolicyAvailable } from '../../config/legal';
import { useTheme } from '../../contexts/ThemeContext';
import type { ConsentKind } from '../../domain/consent';
import { MIN_FONT_SIZE } from '../../theme/a11y';
import { getMenuColors } from '../../theme/menu';
import { spacing } from '../../theme/tokens';
import { openPrivacyPolicy } from '../../utils/privacyPolicy';
import { ClinicalButton } from '../common/ClinicalButton';
import { getConsentCopy } from './consentCopy';

interface ConsentTextProps {
  kind: ConsentKind;
  language: string;
}

export function ConsentText({ kind, language }: ConsentTextProps) {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  const isTr = language === 'tr';
  const copy = getConsentCopy(kind, language);

  return (
    <View style={styles.container}>
      <Text style={[styles.intro, { color: menu.label }]}>{copy.intro}</Text>
      {copy.sections.map(section => (
        <View key={section.heading}>
          <Text style={[styles.heading, { color: menu.label }]} accessibilityRole="header">
            {section.heading}
          </Text>
          <Text style={[styles.body, { color: menu.secondaryText }]}>{section.body}</Text>
        </View>
      ))}
      {isPrivacyPolicyAvailable() ? (
        <ClinicalButton
          title={isTr ? 'Gizlilik politikasını oku' : 'Read the privacy policy'}
          variant="tertiary"
          icon="open-outline"
          onPress={() => void openPrivacyPolicy()}
        />
      ) : null}
      {CONSENT_TEXT_APPROVED ? null : (
        <Text style={[styles.draft, { color: menu.secondaryText }]}>
          {isTr ? 'Taslak metin: hukukçu onayı bekleniyor.' : 'Draft text: awaiting legal review.'}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.lg,
    paddingBottom: spacing.lg,
  },
  intro: {
    fontSize: 16,
    lineHeight: 24,
  },
  heading: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
  draft: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    fontStyle: 'italic',
  },
});
