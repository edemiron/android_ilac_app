/**
 * SecurityToggleCard — Uygulama kilidi ve biyometrik giriş anahtarları ("Dolu Göz" menü dili)
 *
 * İki anahtar tek grupta; tüm satır dokunulabilir (ToggleRow). İkinci satır şimdiki durumu söyler.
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

interface SecurityToggleCardProps {
  securityEnabled: boolean;
  onToggleSecurity: (enabled: boolean) => void;
  biometricAvailable: boolean;
  biometricsEnabled: boolean;
  biometricType: string;
  onToggleBiometric: (enabled: boolean) => void;
  language: string;
}

export function SecurityToggleCard({
  securityEnabled,
  onToggleSecurity,
  biometricAvailable,
  biometricsEnabled,
  biometricType,
  onToggleBiometric,
  language,
}: SecurityToggleCardProps) {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  const isTr = language === 'tr';

  const lockLabel = isTr ? 'Uygulama kilidi' : 'App lock';
  const lockStatus = securityEnabled
    ? isTr
      ? 'Uygulamayı açarken PIN veya biyometrik istenir'
      : 'PIN or biometrics required to open'
    : isTr
      ? 'Kapalı, uygulama doğrulamasız açılır'
      : 'Off, the app opens without verification';

  const biometricLabel = isTr
    ? `Biyometrik giriş (${biometricType})`
    : `Biometrics (${biometricType})`;
  const biometricStatus = biometricsEnabled
    ? isTr
      ? 'Parmak izi veya yüz tanıma ile anında açılır'
      : 'Fast unlock with biometrics'
    : isTr
      ? 'Kapalı'
      : 'Off';

  return (
    <SettingsSection
      title={isTr ? 'Giriş koruması ve biyometri' : 'Sign-in protection and biometrics'}
    >
      <ToggleRow
        style={[styles.row, { borderTopColor: menu.hairline }]}
        value={securityEnabled}
        onValueChange={onToggleSecurity}
        label={lockLabel}
        hint={lockStatus}
      >
        <SettingIcon name="shield-checkmark" />
        <View style={styles.texts}>
          <Text style={[styles.title, { color: menu.label }]}>{lockLabel}</Text>
          <Text style={[styles.subtitle, { color: menu.secondaryText }]}>{lockStatus}</Text>
        </View>
      </ToggleRow>

      {biometricAvailable && (
        <ToggleRow
          style={[styles.row, { borderTopColor: menu.hairline }]}
          value={biometricsEnabled}
          onValueChange={onToggleBiometric}
          label={biometricLabel}
          hint={biometricStatus}
        >
          <SettingIcon name="finger-print" />
          <View style={styles.texts}>
            <Text style={[styles.title, { color: menu.label }]}>{biometricLabel}</Text>
            <Text style={[styles.subtitle, { color: menu.secondaryText }]}>{biometricStatus}</Text>
          </View>
        </ToggleRow>
      )}
    </SettingsSection>
  );
}

const styles = StyleSheet.create({
  // SettingRow ile aynı ölçü: 64dp, üstte ayırıcı (ilkinin kenarını bölüm gizler).
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: MENU.row.list,
    borderTopWidth: 1,
  },
  texts: {
    flex: 1,
    marginRight: spacing.md,
  },
  title: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  subtitle: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
  },
});
