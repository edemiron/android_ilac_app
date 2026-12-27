/**
 * MissedDoseTriageModal.tsx — Kaçırılan Doz Klinik Rehberlik Modalı (Sprint 104)
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { MissedDoseEvaluation } from '../../utils/clinicalSafetyEngine';
import { useTheme } from '../../contexts/ThemeContext';
import { MIN_FONT_SIZE } from '../../theme/a11y';
import { getMenuColors, MENU } from '../../theme/menu';
import { spacing } from '../../theme/tokens';
import { ClinicalButton } from './ClinicalButton';
import { ModalSheet } from './ModalSheet';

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
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  const isTr = language === 'tr';

  // Uygulama geciken doz için "al / atla" KARARI VERMEZ (bkz.
  // clinicalSafetyEngine.evaluateMissedDoseAction). Bu yüzden pencere bir onay (yeşil tik) ya da
  // yasak (kırmızı ünlem) gibi değil, nötr bir bilgilendirme olarak çizilir.
  return (
    <ModalSheet
      visible={visible}
      title={isTr ? evaluation.titleTr : evaluation.titleEn}
      closeLabel={isTr ? 'Kapat' : 'Close'}
      onClose={onClose}
      scrollable
      actions={
        <ClinicalButton
          title={isTr ? 'Tamam, anladım' : 'Okay, understood'}
          onPress={onClose}
          fullWidth
        />
      }
    >
      <Text style={[styles.description, { color: menu.label }]}>
        {isTr ? evaluation.descriptionTr : evaluation.descriptionEn}
      </Text>

      <View style={[styles.tipBox, { backgroundColor: menu.tray, borderColor: menu.hairline }]}>
        <Ionicons name="information-circle-outline" size={MENU.icon.row} color={menu.icon} />
        <Text style={[styles.tipText, { color: menu.label }]}>
          {isTr ? evaluation.safetyTipTr : evaluation.safetyTipEn}
        </Text>
      </View>
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  description: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: spacing.lg,
  },
  tipBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    borderRadius: MENU.radius.tile,
    borderWidth: 1,
    padding: spacing.md,
  },
  tipText: {
    flex: 1,
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    fontWeight: '600',
  },
});
