/**
 * CaregiverGuestNotice — Misafir modu bilgilendirme kartı
 *
 * Aile ve bakıcı takibinin canlı bulut senkronizasyonu gerektirdiğini
 * ve Google/e-posta ile oturum açılması gerektiğini kullanıcıya bildirir.
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import type { ThemeColors } from '../../../contexts/ThemeContext';
import { MIN_FONT_SIZE } from '../../../theme/a11y';
import { getMenuColors, MENU } from '../../../theme/menu';
import { ClinicalButton } from '../../../components/common/ClinicalButton';

interface CaregiverGuestNoticeProps {
  colors: ThemeColors;
  language: string;
  onGoogleSignIn?: () => void;
  onSignIn?: () => void;
  isGoogleAvailable?: boolean;
}

export function CaregiverGuestNotice({
  colors,
  language,
  onGoogleSignIn,
  onSignIn,
  isGoogleAvailable = true,
}: CaregiverGuestNoticeProps) {
  const isTr = language === 'tr';
  const menu = getMenuColors(colors);

  return (
    <View
      style={[styles.container, { backgroundColor: menu.groupSurface, borderColor: menu.hairline }]}
    >
      <View style={styles.contentRow}>
        <View style={styles.icon}>
          <Ionicons name="cloud-offline-outline" size={MENU.icon.row} color={colors.warningText} />
        </View>
        <View style={styles.textContainer}>
          <Text style={[styles.title, { color: menu.label }]} accessibilityRole="header">
            {isTr ? 'Canlı takip için oturum açın' : 'Sign in for live tracking'}
          </Text>
          <Text style={[styles.description, { color: menu.secondaryText }]}>
            {isTr
              ? 'Aile ve bakıcı takibi hasta ve bakıcı arasındaki ilaç verilerini bulut üzerinden anlık eşitler. Devam etmek için hesabınıza giriş yapın.'
              : 'Family and caregiver tracking syncs medication logs in real-time via the cloud. Please sign in to connect.'}
          </Text>
        </View>
      </View>

      <View style={styles.buttonRow}>
        {onGoogleSignIn && isGoogleAvailable && (
          <ClinicalButton
            title={isTr ? 'Google ile giriş yap' : 'Sign in with Google'}
            icon="logo-google"
            onPress={onGoogleSignIn}
            fullWidth
          />
        )}

        {onSignIn && (
          <ClinicalButton
            title={isTr ? 'E-posta ile giriş ya da kayıt' : 'Sign in or register with email'}
            variant="secondary"
            icon="mail-outline"
            onPress={onSignIn}
            fullWidth
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 8,
    borderRadius: MENU.radius.group,
    borderWidth: 1,
    padding: 14,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  icon: {
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
    marginBottom: 4,
  },
  description: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
  },
  buttonRow: {
    gap: 8,
    marginTop: 12,
  },
});
