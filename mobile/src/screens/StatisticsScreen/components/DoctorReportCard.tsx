/**
 * DoctorReportCard — Doktora/Eczacıya Klinik PDF Raporu Paylaşım Kartı
 *
 * 2026 Modern Clinical Sharing Station:
 * - Güven veren steteskop & klinik dosya tasarımı
 * - WhatsApp ve E-posta ile hekime tek tıkla resmi PDF paylaşımı
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import type { ThemeColors } from '../../../contexts/ThemeContext';
import { MIN_FONT_SIZE, MIN_TOUCH_TARGET } from '../../../theme/a11y';
import { useLargeFontScale } from '../../../hooks/useLargeFontScale';
import { ensureContrast } from '../../../theme/contrast';
import { inkOnTint, primaryTintInk } from '../../../theme/primaryTint';

/** WhatsApp düğmesi: açıkta opak #DCFCE7 zemin, koyuda %15 yeşil ton (colors.card üstünde). */
const WHATSAPP_GREEN = '#22C55E';
const WHATSAPP_LIGHT_BG = '#DCFCE7';

interface DoctorReportCardProps {
  onShowPDFOptions: () => void;
  onShareWhatsApp?: () => void;
  isGeneratingPDF: boolean;
  colors: ThemeColors;
  isDark?: boolean;
  language: string;
}

export function DoctorReportCard({
  onShowPDFOptions,
  onShareWhatsApp,
  isGeneratingPDF,
  colors,
  isDark,
  language,
}: DoctorReportCardProps) {
  const isTr = language === 'tr';
  // Büyük yazıda (≥1.3) iki düğme yan yana sığmaz: alt alta, tam genişlikte.
  const largeFont = useLargeFontScale();
  // #16A34A / #DCFCE7 = 3,0:1 idi: yeşil ton korunarak zemine göre AA'ya türetilir.
  const whatsappInk = isDark
    ? inkOnTint(WHATSAPP_GREEN, 0.15, colors.card)
    : ensureContrast('#16A34A', WHATSAPP_LIGHT_BG);

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.card,
            borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)',
          },
        ]}
      >
        <View style={styles.headerRow}>
          <View style={[styles.iconBg, { backgroundColor: `${colors.primary}18` }]}>
            <Ionicons name="fitness-outline" size={20} color={primaryTintInk(colors)} />
          </View>
          <View style={styles.headerTextCol}>
            <Text style={[styles.title, { color: colors.text }]}>
              {isTr ? 'HEKİM & ECZACI KLİNİK RAPORU' : 'CLINICAL ADHERENCE REPORT'}
            </Text>
            <Text style={[styles.subtitle, { color: isDark ? '#94A3B8' : colors.textSecondary }]}>
              {isTr ? 'Resmi PDF Dökümü' : 'Official PDF Export'}
            </Text>
          </View>
        </View>

        <Text style={[styles.description, { color: isDark ? '#CBD5E1' : colors.textSecondary }]}>
          {isTr
            ? 'Tedavi uyum geçmişinizi, atlanan dozları ve saatleri içeren detaylı klinik PDF raporunu tek tıkla doktorunuzla WhatsApp veya E-posta üzerinden paylaşın.'
            : 'Export and share a clinical PDF adherence report with your doctor or pharmacist via WhatsApp or Email.'}
        </Text>

        <View style={[styles.buttonRow, largeFont && styles.buttonRowStacked]}>
          <TouchableOpacity
            style={[
              styles.exportBtn,
              largeFont && styles.btnStacked,
              { backgroundColor: colors.primary },
            ]}
            onPress={onShowPDFOptions}
            disabled={isGeneratingPDF}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={isTr ? 'Doktora Rapor Gönder' : 'Share Report'}
          >
            {isGeneratingPDF ? (
              <ActivityIndicator color={colors.textOnPrimary} size="small" />
            ) : (
              <>
                <Ionicons name="document-text-outline" size={18} color={colors.textOnPrimary} />
                <Text style={[styles.exportBtnText, { color: colors.textOnPrimary }]}>
                  {isTr ? 'Resmi PDF Raporu' : 'Generate PDF'}
                </Text>
              </>
            )}
          </TouchableOpacity>

          {onShareWhatsApp && (
            <TouchableOpacity
              style={[
                styles.whatsappBtn,
                largeFont && styles.btnStacked,
                {
                  backgroundColor: isDark ? 'rgba(34, 197, 94, 0.15)' : WHATSAPP_LIGHT_BG,
                  borderColor: isDark ? 'rgba(34, 197, 94, 0.3)' : '#86EFAC',
                },
              ]}
              onPress={onShareWhatsApp}
              activeOpacity={0.8}
            >
              <Ionicons name="logo-whatsapp" size={18} color={whatsappInk} />
              <Text style={[styles.whatsappBtnText, { color: whatsappInk }]}>
                {isTr ? 'WhatsApp Özeti' : 'Share Summary'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    marginBottom: 20,
  },
  card: {
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    gap: 12,
  },
  iconBg: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextCol: {
    flex: 1,
  },
  title: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  subtitle: {
    fontSize: MIN_FONT_SIZE,
    marginTop: 1,
  },
  description: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    marginBottom: 14,
  },
  buttonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  buttonRowStacked: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  btnStacked: {
    flex: 0,
    alignSelf: 'stretch',
  },
  exportBtn: {
    flex: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: MIN_TOUCH_TARGET,
    paddingVertical: 12,
    borderRadius: 14,
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 3,
  },
  exportBtnText: {
    flexShrink: 1,
    fontSize: MIN_FONT_SIZE,
    fontWeight: '700',
  },
  whatsappBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: MIN_TOUCH_TARGET,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    gap: 6,
  },
  whatsappBtnText: {
    flexShrink: 1,
    color: '#16A34A',
    fontSize: MIN_FONT_SIZE,
    fontWeight: '700',
  },
});
