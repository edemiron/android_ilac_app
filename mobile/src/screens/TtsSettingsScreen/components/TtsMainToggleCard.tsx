/**
 * TtsMainToggleCard — Ana sesli bildirim anahtarı ("Dolu Göz" menü dili)
 *
 * Tek ToggleRow; tüm satır dokunulabilir. İkinci satır şimdiki durumu söyler (emoji ve ●/○ yok).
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

interface TtsMainToggleCardProps {
  ttsEnabled: boolean;
  onToggleTts: (enabled: boolean) => void;
  language: string;
}

export function TtsMainToggleCard({ ttsEnabled, onToggleTts, language }: TtsMainToggleCardProps) {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  const isTr = language === 'tr';

  const label = isTr ? 'Sesli hatırlatıcı (TTS)' : 'Voice reminder (TTS)';
  const status = ttsEnabled
    ? isTr
      ? 'Açık, alarmlarda sesli duyuru yapılır'
      : 'On, voice announcements enabled'
    : isTr
      ? 'Kapalı, yalnız standart alarm çalar'
      : 'Off, standard alarms only';

  return (
    <SettingsSection>
      <ToggleRow
        style={[styles.cardHeader, { borderTopColor: menu.hairline }]}
        value={ttsEnabled}
        onValueChange={onToggleTts}
        label={label}
        hint={status}
      >
        <SettingIcon name={ttsEnabled ? 'volume-high' : 'volume-mute'} />
        <View style={styles.cardHeaderText}>
          <Text style={[styles.cardTitle, { color: menu.label }]}>{label}</Text>
          <Text style={[styles.cardSubtitle, { color: menu.secondaryText }]}>{status}</Text>
        </View>
      </ToggleRow>
    </SettingsSection>
  );
}

const styles = StyleSheet.create({
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: MENU.row.list,
    borderTopWidth: 1,
  },
  cardHeaderText: {
    flex: 1,
    marginRight: spacing.md,
  },
  cardTitle: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  cardSubtitle: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
  },
});
