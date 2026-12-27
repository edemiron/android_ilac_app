/**
 * Hesap ve veri silme onay ekranı.
 *
 * Tasarım kararları ve gerekçeleri:
 *
 * - **Neyin silineceği kalem kalem yazılı** (`DELETED_DATA_ITEMS`). KVKK
 *   aydınlatma yükümlülüğü somutluk istiyor; "tüm verileriniz" yeterli değil.
 * - **Onay kelimesi elle yazılıyor.** İki dokunuşluk bir "Emin misiniz?"
 *   diyaloğu bir ilaç uygulamasında yeterli değil: kullanıcı okumadan
 *   onaylıyor. Yazma eylemi okumaya zorluyor.
 * - **Yıkıcı düğme SAĞDA ve pasif başlıyor.** Onay kelimesi doğru yazılana
 *   kadar gerçekten `disabled` — v1.7.7'de "görünen ama basılabilen"
 *   düğmelerin yol açtığı hatayı tekrarlamamak için `accessibilityState` de
 *   ayarlanıyor.
 * - **Vazgeç düğmesi her zaman erişilebilir**, silme sürerken bile devre dışı
 *   bırakılmıyor mu? Bırakılıyor: silme başladıktan sonra iptal etmek
 *   mümkün değil ve iptal edilebilirmiş gibi görünen bir düğme yalan olurdu.
 */

import React from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';

import { ClinicalButton } from '../common/ClinicalButton';
import { ModalSheet } from '../common/ModalSheet';
import { useTheme } from '../../contexts/ThemeContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { DELETED_DATA_ITEMS, DELETION_CONFIRMATION_WORD } from '../../domain/accountDeletion';
import { MIN_FONT_SIZE } from '../../theme/a11y';
import { getMenuColors, MENU } from '../../theme/menu';
import { spacing } from '../../theme/tokens';
import type { AccountDeletionPhase } from '../../hooks/useAccountDeletion';

interface AccountDeletionModalProps {
  visible: boolean;
  phase: AccountDeletionPhase;
  errorMessage: string | null;
  confirmationInput: string;
  canDelete: boolean;
  onChangeConfirmation: (value: string) => void;
  onConfirm: () => void;
  onCancel: () => void;
}

export const AccountDeletionModal: React.FC<AccountDeletionModalProps> = ({
  visible,
  phase,
  errorMessage,
  confirmationInput,
  canDelete,
  onChangeConfirmation,
  onConfirm,
  onCancel,
}) => {
  // Gizliyken hicbir sey kurulmuyor. Iki gerekce:
  // 1. React Native `Modal`, `visible={false}` iken bile cocuklarini MONTE
  //    ediyor; yani gorunmeyen bir onay ekrani her Ayarlar render'inda
  //    bosuna kuruluyordu.
  // 2. Yalnizca bu yuzden SettingsScreen testi kirildi: gizli modal
  //    `useTheme()` cagiriyor ve o testte ThemeProvider yok.
  // Erken cikis hook'lardan ONCE geliyor; bilerek, cunku bilesen ya tamamen
  // kurulur ya hic kurulmaz — kosullu hook sorunu olusmuyor.
  if (!visible) return null;

  return (
    <AccountDeletionSheet
      {...{
        phase,
        errorMessage,
        confirmationInput,
        canDelete,
        onChangeConfirmation,
        onConfirm,
        onCancel,
      }}
    />
  );
};

type SheetProps = Omit<AccountDeletionModalProps, 'visible'>;

const AccountDeletionSheet: React.FC<SheetProps> = ({
  phase,
  errorMessage,
  confirmationInput,
  canDelete,
  onChangeConfirmation,
  onConfirm,
  onCancel,
}) => {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  const { language } = useLanguage();

  const isTr = language === 'tr';
  const isDeleting = phase === 'deleting';
  const word = DELETION_CONFIRMATION_WORD[isTr ? 'tr' : 'en'];
  const items = DELETED_DATA_ITEMS[isTr ? 'tr' : 'en'];

  return (
    <ModalSheet
      visible
      title={isTr ? 'Hesabımı ve verilerimi sil' : 'Delete my account and data'}
      // Geri tuşu eskisi gibi vazgeçer; "Vazgeç" altta olduğu için ayrı kapat düğmesi yok.
      onClose={onCancel}
      showCloseButton={false}
      dismissOnBackdrop={false}
      scrollable
      actions={
        <View style={styles.actions}>
          <ClinicalButton
            title={isTr ? 'Vazgeç' : 'Cancel'}
            variant="secondary"
            onPress={onCancel}
            disabled={isDeleting}
            style={styles.action}
          />
          <ClinicalButton
            title={isTr ? 'Kalıcı olarak sil' : 'Delete permanently'}
            variant="danger"
            onPress={onConfirm}
            disabled={!canDelete || isDeleting}
            loading={isDeleting}
            style={styles.action}
            textStyle={styles.actionText}
          />
        </View>
      }
    >
      <Text style={[styles.lead, { color: menu.danger }]}>
        {isTr
          ? 'Bu işlem geri alınamaz. Silinen veriler bulut yedeğinden kurtarılamaz.'
          : 'This cannot be undone. Deleted data cannot be recovered from any backup.'}
      </Text>

      <Text style={[styles.sectionLabel, { color: menu.label }]}>
        {isTr ? 'Silinecekler' : 'What will be deleted'}
      </Text>

      {items.map(item => (
        <View key={item} style={styles.itemRow}>
          <Ionicons name="close-circle-outline" size={MENU.icon.glyph + 4} color={menu.danger} />
          <Text style={[styles.itemText, { color: menu.label }]}>{item}</Text>
        </View>
      ))}

      <Text style={[styles.sectionLabel, { color: menu.label }]}>
        {isTr ? `Onaylamak için aşağıya ${word} yazın` : `Type ${word} below to confirm`}
      </Text>

      <TextInput
        value={confirmationInput}
        onChangeText={onChangeConfirmation}
        editable={!isDeleting}
        autoCapitalize="characters"
        autoCorrect={false}
        placeholder={word}
        placeholderTextColor={menu.secondaryText}
        accessibilityLabel={isTr ? `Onay kelimesi: ${word}` : `Confirmation word: ${word}`}
        style={[
          styles.input,
          {
            color: menu.label,
            borderColor: canDelete ? menu.danger : menu.outline,
            backgroundColor: colors.inputBackground,
          },
        ]}
      />

      {errorMessage ? (
        <Text style={[styles.error, { color: menu.danger }]}>{errorMessage}</Text>
      ) : null}
    </ModalSheet>
  );
};

const styles = StyleSheet.create({
  lead: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  sectionLabel: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginBottom: spacing.xs + 2,
  },
  itemText: {
    flex: 1,
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
  },
  input: {
    borderWidth: 1,
    borderRadius: MENU.radius.action,
    paddingHorizontal: spacing.md,
    // Sabit `height` YOK: sistem yazi olcegi buyudugunde kirpmasin.
    minHeight: 52,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 2,
    textAlign: 'center',
  },
  error: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    marginTop: spacing.md,
    fontWeight: '600',
  },
  // Yıkıcı düğme sağda; ikisi eşit genişlikte.
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  action: {
    flex: 1,
  },
  actionText: {
    flexShrink: 1,
  },
});
