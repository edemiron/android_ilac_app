/**
 * CaregiverQRModal — Davet QR kodu ve Paylaşım modalı
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { ModalSheet } from '../../../components/common/ModalSheet';
import { ClinicalButton } from '../../../components/common/ClinicalButton';
import type { ThemeColors } from '../../../contexts/ThemeContext';
import { MIN_FONT_SIZE } from '../../../theme/a11y';

interface CaregiverQRModalProps {
  visible: boolean;
  onClose: () => void;
  currentInviteCode: string | null;
  qrCodeData: string | null;
  onShareInvite: () => void;
  colors: ThemeColors;
  t: {
    qrTitle: string;
    close: string;
    shareInvite: string;
    qrSubtitle: string;
  };
}

export function CaregiverQRModal({
  visible,
  onClose,
  currentInviteCode,
  qrCodeData,
  onShareInvite,
  colors,
  t,
}: CaregiverQRModalProps) {
  return (
    <ModalSheet
      visible={visible}
      title={t.qrTitle}
      closeLabel={t.close}
      onClose={onClose}
      scrollable
      actions={
        currentInviteCode ? (
          <ClinicalButton
            title={t.shareInvite}
            icon="share-outline"
            onPress={onShareInvite}
            fullWidth
          />
        ) : null
      }
    >
      {currentInviteCode && (
        <View style={styles.modalContent}>
          <QRCode
            value={qrCodeData || currentInviteCode}
            size={200}
            color={colors.text}
            backgroundColor="transparent"
          />
          <Text style={[styles.inviteCodeText, { color: colors.text }]}>{currentInviteCode}</Text>
          <Text style={[styles.qrSubtitle, { color: colors.textSecondary }]}>{t.qrSubtitle}</Text>
        </View>
      )}
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  modalContent: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  inviteCodeText: {
    fontSize: 24,
    fontWeight: 'bold',
    letterSpacing: 4,
    marginTop: 16,
    marginBottom: 8,
  },
  qrSubtitle: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 8,
  },
});
