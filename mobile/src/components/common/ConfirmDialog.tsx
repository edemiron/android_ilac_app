/**
 * ConfirmDialog — onay sheet'i ("Dolu Göz" menü dili).
 *
 * Düğmeler köşeli: "Vazgeç" çerçeveli, onay dolgulu. Yıkıcı onay dolgulu kırmızıdır; bu,
 * kullanıcının son adımıdır (menüdeki yıkıcı satır dolgu almaz).
 */

import React from 'react';
import { Text, View, StyleSheet } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { spacing } from '../../theme/tokens';
import { ClinicalButton } from './ClinicalButton';
import { ModalSheet } from './ModalSheet';

export interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message?: string;
  /** Body slot — message altında ek içerik (örn. silinecek öğe listesi). */
  children?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  /** Cancel butonunu gizle (tek butonlu info dialog için). */
  hideCancel?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmDialog({
  visible,
  title,
  message,
  children,
  confirmLabel = 'Onayla',
  cancelLabel = 'Vazgeç',
  destructive = false,
  hideCancel = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const { colors } = useTheme();

  const handleConfirm = () => {
    onConfirm();
    onClose();
  };

  return (
    <ModalSheet
      visible={visible}
      title={title}
      onClose={onClose}
      scrollable
      actions={
        <View style={styles.actions}>
          {!hideCancel && (
            <ClinicalButton
              title={cancelLabel}
              onPress={onClose}
              variant="secondary"
              style={styles.button}
            />
          )}
          <ClinicalButton
            title={confirmLabel}
            onPress={handleConfirm}
            variant={destructive ? 'danger' : 'primary'}
            style={styles.button}
          />
        </View>
      }
    >
      {message ? (
        <Text style={[styles.message, { color: colors.textSecondary }]}>{message}</Text>
      ) : null}
      {children}
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  message: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: spacing.sm,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  button: {
    flex: 1,
  },
});
