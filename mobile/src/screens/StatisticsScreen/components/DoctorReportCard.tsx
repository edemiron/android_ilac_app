/**
 * DoctorReportCard — Doktora/Eczacıya Klinik PDF Raporu Paylaşım Kartı
 *
 * 2026 Modern Clinical Sharing Station:
 * - Güven veren steteskop & klinik dosya tasarımı
 * - WhatsApp ve E-posta ile hekime tek tıkla resmi PDF paylaşımı
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import type { ThemeColors } from '../../../contexts/ThemeContext';
import { ClinicalButton } from '../../../components/common/ClinicalButton';
import { MIN_FONT_SIZE } from '../../../theme/a11y';
import { useLargeFontScale } from '../../../hooks/useLargeFontScale';
import { primaryTintInk } from '../../../theme/primaryTint';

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
              {isTr ? 'Hekim ve eczacı klinik raporu' : 'Clinical adherence report'}
            </Text>
            <Text style={[styles.subtitle, { color: isDark ? '#94A3B8' : colors.textSecondary }]}>
              {isTr ? 'Resmi PDF dökümü' : 'Official PDF export'}
            </Text>
          </View>
        </View>

        <Text style={[styles.description, { color: isDark ? '#CBD5E1' : colors.textSecondary }]}>
          {isTr
            ? 'Tedavi uyum geçmişinizi, atlanan dozları ve saatleri içeren detaylı klinik PDF raporunu tek tıkla doktorunuzla WhatsApp veya E-posta üzerinden paylaşın.'
            : 'Export and share a clinical PDF adherence report with your doctor or pharmacist via WhatsApp or Email.'}
        </Text>

        {/* Köşeli = eylem: birincil PDF, ikincil paylaşım; tema dışı yeşil yok. */}
        <View style={[styles.buttonRow, largeFont && styles.buttonRowStacked]}>
          <ClinicalButton
            title={isTr ? 'Resmi PDF raporu' : 'Generate PDF'}
            icon="document-text-outline"
            onPress={onShowPDFOptions}
            loading={isGeneratingPDF}
            style={largeFont ? styles.btnStacked : styles.btn}
          />

          {onShareWhatsApp && (
            <ClinicalButton
              title={isTr ? 'WhatsApp özeti' : 'Share summary'}
              icon="logo-whatsapp"
              variant="secondary"
              onPress={onShareWhatsApp}
              style={largeFont ? styles.btnStacked : styles.btn}
            />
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
  btn: {
    flex: 1,
  },
  btnStacked: {
    flex: 0,
    alignSelf: 'stretch',
  },
});
