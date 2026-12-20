/**
 * TtsOptionsCard — Ne Söylensin? (İlaç Adı, Dozaj, Talimatlar)
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import type { ThemeColors } from '../../../contexts/ThemeContext';
import { MIN_FONT_SIZE } from '../../../theme/a11y';
import { ToggleRow } from '../../../components/common/ToggleRow';

interface TtsOptionsCardProps {
  ttsSpeakMedicineName: boolean;
  onToggleSpeakName: (enabled: boolean) => void;
  ttsSpeakDosage: boolean;
  onToggleSpeakDosage: (enabled: boolean) => void;
  ttsSpeakInstructions: boolean;
  onToggleSpeakInstructions: (enabled: boolean) => void;
  colors: ThemeColors;
  language: string;
}

export function TtsOptionsCard({
  ttsSpeakMedicineName,
  onToggleSpeakName,
  ttsSpeakDosage,
  onToggleSpeakDosage,
  ttsSpeakInstructions,
  onToggleSpeakInstructions,
  colors,
  language,
}: TtsOptionsCardProps) {
  const isTr = language === 'tr';

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.cardHeader}>
        <View style={[styles.iconBg, { backgroundColor: 'rgba(59, 130, 246, 0.12)' }]}>
          <Text style={styles.iconText}>📝</Text>
        </View>
        <View style={styles.headerTextContainer}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            {isTr ? 'Ne Söylensin?' : 'What to Announce?'}
          </Text>
          <Text style={[styles.cardSubtitle, { color: colors.textSecondary }]}>
            {isTr
              ? 'Duyuruda yer alacak detayları seçin'
              : 'Choose details included in the voice alert'}
          </Text>
        </View>
      </View>

      <View style={[styles.divider, { backgroundColor: colors.divider || 'rgba(0,0,0,0.06)' }]} />

      {/* 1. İlaç Adı */}
      <ToggleRow
        style={styles.optionRow}
        value={ttsSpeakMedicineName}
        onValueChange={onToggleSpeakName}
        label={isTr ? 'İlaç Adı' : 'Medicine Name'}
        hint={isTr ? 'Örn: "Aspirin"' : 'e.g. "Aspirin"'}
        trackColor={{ false: colors.border, true: colors.primary }}
        // Açıkken iz rengi colors.primary: düğme onun üstünde okunur kalsın.
        thumbColor={ttsSpeakMedicineName ? colors.textOnPrimary : '#FFFFFF'}
      >
        <View style={styles.optionInfo}>
          <Text style={[styles.optionLabel, { color: colors.text }]}>
            {isTr ? '💊 İlaç Adı' : '💊 Medicine Name'}
          </Text>
          <Text style={[styles.optionDesc, { color: colors.textSecondary }]}>
            {isTr ? 'Örn: "Aspirin"' : 'e.g. "Aspirin"'}
          </Text>
        </View>
      </ToggleRow>

      {/* 2. Dozaj */}
      <ToggleRow
        style={styles.optionRow}
        value={ttsSpeakDosage}
        onValueChange={onToggleSpeakDosage}
        label={isTr ? 'Dozaj Bilgisi' : 'Dosage Amount'}
        hint={isTr ? 'Örn: "500 miligram"' : 'e.g. "500 milligrams"'}
        trackColor={{ false: colors.border, true: colors.primary }}
        thumbColor={ttsSpeakDosage ? colors.textOnPrimary : '#FFFFFF'}
      >
        <View style={styles.optionInfo}>
          <Text style={[styles.optionLabel, { color: colors.text }]}>
            {isTr ? '💉 Dozaj Bilgisi' : '💉 Dosage Amount'}
          </Text>
          <Text style={[styles.optionDesc, { color: colors.textSecondary }]}>
            {isTr ? 'Örn: "500 miligram"' : 'e.g. "500 milligrams"'}
          </Text>
        </View>
      </ToggleRow>

      {/* 3. Talimatlar */}
      <ToggleRow
        style={[styles.optionRow, { borderBottomWidth: 0 }]}
        value={ttsSpeakInstructions}
        onValueChange={onToggleSpeakInstructions}
        label={isTr ? 'Kullanım Talimatı' : 'Usage Instructions'}
        hint={isTr ? 'Örn: "Tok karnına alınız"' : 'e.g. "Take after meal"'}
        trackColor={{ false: colors.border, true: colors.primary }}
        thumbColor={ttsSpeakInstructions ? colors.textOnPrimary : '#FFFFFF'}
      >
        <View style={styles.optionInfo}>
          <Text style={[styles.optionLabel, { color: colors.text }]}>
            {isTr ? '🍽️ Kullanım Talimatı' : '🍽️ Usage Instructions'}
          </Text>
          <Text style={[styles.optionDesc, { color: colors.textSecondary }]}>
            {isTr ? 'Örn: "Tok karnına alınız"' : 'e.g. "Take after meal"'}
          </Text>
        </View>
      </ToggleRow>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBg: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  iconText: {
    fontSize: 22,
  },
  headerTextContainer: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  cardSubtitle: {
    fontSize: MIN_FONT_SIZE,
    marginTop: 2,
    lineHeight: 20,
  },
  divider: {
    height: 1,
    marginVertical: 14,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    minHeight: 56,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.04)',
  },
  optionInfo: {
    flex: 1,
    marginRight: 10,
  },
  optionLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  optionDesc: {
    fontSize: MIN_FONT_SIZE,
    marginTop: 2,
  },
});
