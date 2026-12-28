/**
 * CloudSyncOffNotice — eşitleme rızası yokken "Beni takip edenler" sekmesinin üst kartı.
 *
 * Koruma kartının YERİNE çizilir: o kart yakınlara anlık bildirim gittiğini söyler, rıza
 * yokken bu doğru değildir. Hasta, bakıcısının kendisini izlediğini sanmamalı.
 */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { ClinicalButton } from '../../../components/common/ClinicalButton';
import type { ThemeColors } from '../../../contexts/ThemeContext';
import { requestConsent } from '../../../services/consentPrompt';
import { getMenuColors, MENU } from '../../../theme/menu';
import { spacing } from '../../../theme/tokens';

interface CloudSyncOffNoticeProps {
  colors: ThemeColors;
  language: string;
}

export function CloudSyncOffNotice({ colors, language }: CloudSyncOffNoticeProps) {
  const isTr = language === 'tr';
  const menu = getMenuColors(colors);

  return (
    <View
      style={[styles.container, { backgroundColor: menu.groupSurface, borderColor: menu.hairline }]}
    >
      <View style={styles.row}>
        <Ionicons name="cloud-offline-outline" size={MENU.icon.row} color={colors.warningText} />
        <View style={styles.texts}>
          <Text style={[styles.title, { color: menu.label }]} accessibilityRole="header">
            {isTr ? 'Bulut eşitlemesi kapalı' : 'Cloud sync is off'}
          </Text>
          <Text style={[styles.description, { color: menu.secondaryText }]}>
            {isTr
              ? 'Bakıcınız yeni dozlarınızı göremez ve bildirim almaz. Acil yardım (SOS) çağrısı bundan etkilenmez.'
              : 'Your caregiver cannot see your new doses and gets no notifications. The emergency (SOS) call is not affected.'}
          </Text>
        </View>
      </View>
      <ClinicalButton
        title={isTr ? 'Eşitlemeyi aç' : 'Turn on sync'}
        icon="cloud-upload-outline"
        onPress={() => void requestConsent('cloudSync')}
        fullWidth
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: MENU.radius.group,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.md,
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  texts: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
  },
});
