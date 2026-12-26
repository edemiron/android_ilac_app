/**
 * CaregiverEnterCodeCard — Bakıcı Davet Kodu Girme ve QR Tarama Kartı
 *
 * 2026 Modern Bakıcı Bağlantı Arayüzü:
 * - 6 haneli davet kodu girişi (Büyük harf, otomatik formatlama)
 * - QR Kod Tarama entegrasyonu
 * - Anında doğrulama ve hasta takip çemberine bağlanma
 */

import React from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import type { ThemeColors } from '../../../contexts/ThemeContext';
import { MIN_FONT_SIZE, MIN_TOUCH_TARGET } from '../../../theme/a11y';
import { getMenuColors, MENU } from '../../../theme/menu';
import { ClinicalButton } from '../../../components/common/ClinicalButton';

interface CaregiverEnterCodeCardProps {
  code: string;
  onChangeCode: (text: string) => void;
  onSubmitCode: () => void;
  onScanQR: () => void;
  isLoading: boolean;
  colors: ThemeColors;
  language: string;
}

export function CaregiverEnterCodeCard({
  code,
  onChangeCode,
  onSubmitCode,
  onScanQR,
  isLoading,
  colors,
  language,
}: CaregiverEnterCodeCardProps) {
  const menu = getMenuColors(colors);
  const isTr = language === 'tr';
  const isValidLength = code.trim().length === 6;
  const isEnabled = isValidLength && !isLoading;

  const handleTextChange = (text: string) => {
    // Sadece alfanümerik büyük harf, max 6 karakter
    const clean = text
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 6);
    onChangeCode(clean);
  };

  return (
    <View style={styles.container}>
      <Text style={[styles.sectionTitle, { color: colors.text }]} accessibilityRole="header">
        {isTr ? 'Bir yakınınızın takibine katılın' : 'Connect to a loved one'}
      </Text>

      <View
        style={[
          styles.card,
          {
            backgroundColor: menu.groupSurface,
            borderColor: menu.hairline,
          },
        ]}
      >
        {/* Açıklama */}
        <Text style={[styles.cardSubtitle, { color: colors.textSecondary }]}>
          {isTr
            ? 'Takip etmek istediğiniz hastanın paylaştığı 6 haneli davet kodunu girin veya QR kodunu taratın.'
            : 'Enter the 6-character invite code or scan the QR code shared by the patient.'}
        </Text>

        {/* Kod Giriş Satırı */}
        <View
          style={[
            styles.inputRow,
            {
              backgroundColor: colors.inputBackground,
              borderColor: code.length === 6 ? colors.primary : menu.outline,
            },
          ]}
        >
          <Ionicons
            name="key-outline"
            size={22}
            color={code.length === 6 ? colors.primaryText : menu.icon}
            style={styles.inputIcon}
          />
          <TextInput
            style={[
              styles.codeInput,
              {
                color: colors.text,
              },
            ]}
            placeholder={isTr ? 'Örn: 53DD4F' : 'Ex: 53DD4F'}
            placeholderTextColor={colors.textSecondary}
            value={code}
            onChangeText={handleTextChange}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={6}
            returnKeyType="done"
            onSubmitEditing={isValidLength ? onSubmitCode : undefined}
          />
          {code.length > 0 && (
            <TouchableOpacity
              onPress={() => onChangeCode('')}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={styles.clearBtn}
              accessibilityRole="button"
              accessibilityLabel="Kodu temizle"
            >
              <Ionicons name="close-circle" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>

        {/* Butonlar grubu: bağlan ve QR tara */}
        <View style={styles.buttonGroup}>
          <ClinicalButton
            title={isTr ? 'Bağlan ve takip et' : 'Connect and track'}
            icon="checkmark-circle"
            onPress={onSubmitCode}
            disabled={!isEnabled}
            loading={isLoading}
            style={styles.submitButton}
          />
          <ClinicalButton
            title={isTr ? 'QR tara' : 'Scan QR'}
            variant="secondary"
            icon="qr-code-outline"
            onPress={onScanQR}
            style={styles.qrScanButton}
          />
        </View>

        {/* Güvenlik ve KVKK bilgisi */}
        <View style={[styles.infoBox, { backgroundColor: menu.tray }]}>
          <Ionicons name="shield-checkmark-outline" size={20} color={menu.icon} />
          <Text style={[styles.infoText, { color: menu.secondaryText }]}>
            {isTr
              ? 'Bağlantı kurulduğunda hastanın izin verdiği ölçüde (takvim, geçmiş, doz bildirimleri) sağlık verilerini canlı izleyebilirsiniz.'
              : 'Once linked, you will receive real-time updates and adherence logs as permitted by the patient.'}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 10,
    letterSpacing: -0.2,
  },
  card: {
    padding: 16,
    borderRadius: MENU.radius.group,
    borderWidth: 1,
  },
  cardSubtitle: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    marginBottom: 14,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: MENU.radius.action,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    minHeight: 52,
    marginBottom: 12,
  },
  inputIcon: {
    marginRight: 10,
  },
  codeInput: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 3,
    paddingVertical: 0,
  },
  // Görsel ikon 20dp; dokunma kutusu 48dp (negatif kenar boşluğu satır hizasını korur).
  clearBtn: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    marginRight: -14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 14,
  },
  submitButton: {
    flexGrow: 2,
    flexBasis: 160,
  },
  qrScanButton: {
    flexGrow: 1,
    flexBasis: 110,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderRadius: MENU.radius.action,
  },
  infoText: {
    flex: 1,
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    fontWeight: '500',
  },
});
