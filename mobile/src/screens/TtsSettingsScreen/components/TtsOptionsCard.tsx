/**
 * TtsOptionsCard — Ne söylensin? (ilaç adı, dozaj, talimat) ("Dolu Göz" menü dili)
 *
 * Üç ToggleRow tek grupta. Emoji kalktı; ikinci satır duyurudaki örnek metni gösterir.
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ToggleRow } from '../../../components/common/ToggleRow';
import { SettingIcon } from '../../../components/settings/SettingIcon';
import { SettingsSection } from '../../../components/settings/SettingsSection';
import { useTheme } from '../../../contexts/ThemeContext';
import { MIN_FONT_SIZE } from '../../../theme/a11y';
import { getMenuColors, MENU } from '../../../theme/menu';
import { spacing } from '../../../theme/tokens';

interface TtsOptionsCardProps {
  ttsSpeakMedicineName: boolean;
  onToggleSpeakName: (enabled: boolean) => void;
  ttsSpeakDosage: boolean;
  onToggleSpeakDosage: (enabled: boolean) => void;
  ttsSpeakInstructions: boolean;
  onToggleSpeakInstructions: (enabled: boolean) => void;
  language: string;
}

export function TtsOptionsCard({
  ttsSpeakMedicineName,
  onToggleSpeakName,
  ttsSpeakDosage,
  onToggleSpeakDosage,
  ttsSpeakInstructions,
  onToggleSpeakInstructions,
  language,
}: TtsOptionsCardProps) {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  const isTr = language === 'tr';

  const options = [
    {
      key: 'name',
      icon: 'medkit',
      label: isTr ? 'İlaç adı' : 'Medicine name',
      example: isTr ? 'Örn: "Aspirin"' : 'e.g. "Aspirin"',
      value: ttsSpeakMedicineName,
      onChange: onToggleSpeakName,
    },
    {
      key: 'dosage',
      icon: 'eyedrop',
      label: isTr ? 'Dozaj bilgisi' : 'Dosage amount',
      example: isTr ? 'Örn: "500 miligram"' : 'e.g. "500 milligrams"',
      value: ttsSpeakDosage,
      onChange: onToggleSpeakDosage,
    },
    {
      key: 'instructions',
      icon: 'restaurant',
      label: isTr ? 'Kullanım talimatı' : 'Usage instructions',
      example: isTr ? 'Örn: "Tok karnına alınız"' : 'e.g. "Take after meal"',
      value: ttsSpeakInstructions,
      onChange: onToggleSpeakInstructions,
    },
  ];

  return (
    <SettingsSection
      title={isTr ? 'Ne söylensin?' : 'What to announce?'}
      description={
        isTr ? 'Duyuruda yer alacak detayları seçin' : 'Choose details included in the voice alert'
      }
    >
      {options.map(option => (
        <ToggleRow
          key={option.key}
          style={[styles.optionRow, { borderTopColor: menu.hairline }]}
          value={option.value}
          onValueChange={option.onChange}
          label={option.label}
          hint={option.example}
        >
          <SettingIcon name={option.icon} />
          <View style={styles.optionInfo}>
            <Text style={[styles.optionLabel, { color: menu.label }]}>{option.label}</Text>
            <Text style={[styles.optionDesc, { color: menu.secondaryText }]}>{option.example}</Text>
          </View>
        </ToggleRow>
      ))}
    </SettingsSection>
  );
}

const styles = StyleSheet.create({
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: MENU.row.list,
    borderTopWidth: 1,
  },
  optionInfo: {
    flex: 1,
    marginRight: spacing.md,
  },
  optionLabel: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  optionDesc: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
  },
});
