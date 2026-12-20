/**
 * MissedDoseTriageModal.tsx — Kaçırılan Doz Klinik Rehberlik Modalı (Sprint 104)
 */

import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { MissedDoseEvaluation } from '../../utils/clinicalSafetyEngine';
import { pickOnColor } from '../../theme/contrast';

// Kapat düğmesi dolgusu; yazı rengi dolgudan türetilir (koyu lacivertte beyaz ~14:1).
const CLOSE_BTN_BG = '#1E293B';

interface MissedDoseTriageModalProps {
  visible: boolean;
  onClose: () => void;
  evaluation: MissedDoseEvaluation;
  language: 'tr' | 'en';
}

export function MissedDoseTriageModal({
  visible,
  onClose,
  evaluation,
  language,
}: MissedDoseTriageModalProps) {
  // Uygulama geciken doz icin "al / atla" KARARI VERMEZ (bkz.
  // clinicalSafetyEngine.evaluateMissedDoseAction). Bu yuzden pencere bir
  // onay (yesil tik) ya da yasak (kirmizi unlem) gibi degil, notr bir
  // bilgilendirme olarak cizilir.
  const tone = {
    iconBg: '#EFF6FF',
    icon: '#1D4ED8',
    tipBg: '#EFF6FF',
    tipBorder: '#BFDBFE',
    tipText: '#1E3A8A',
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.header}>
            <View style={[styles.iconBox, { backgroundColor: tone.iconBg }]}>
              <Ionicons name="information-circle" size={32} color={tone.icon} />
            </View>
            <Text style={styles.title}>
              {language === 'tr' ? evaluation.titleTr : evaluation.titleEn}
            </Text>
          </View>

          <Text style={styles.description}>
            {language === 'tr' ? evaluation.descriptionTr : evaluation.descriptionEn}
          </Text>

          <View
            style={[
              styles.tipBox,
              {
                backgroundColor: tone.tipBg,
                borderColor: tone.tipBorder,
              },
            ]}
          >
            <Text style={[styles.tipText, { color: tone.tipText }]}>
              {language === 'tr' ? evaluation.safetyTipTr : evaluation.safetyTipEn}
            </Text>
          </View>

          <TouchableOpacity style={styles.closeBtn} onPress={onClose} activeOpacity={0.8}>
            <Text style={styles.closeBtnText}>
              {language === 'tr' ? 'Tamam, Anladım' : 'Okay, Understood'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 22,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  header: {
    alignItems: 'center',
    marginBottom: 14,
  },
  iconBox: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
    textAlign: 'center',
  },
  description: {
    fontSize: 14,
    lineHeight: 21,
    color: '#4B5563',
    textAlign: 'center',
    marginBottom: 16,
  },
  tipBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    marginBottom: 18,
  },
  tipText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 18,
  },
  closeBtn: {
    backgroundColor: CLOSE_BTN_BG,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  closeBtnText: {
    color: pickOnColor(CLOSE_BTN_BG),
    fontSize: 15,
    fontWeight: '700',
  },
});
