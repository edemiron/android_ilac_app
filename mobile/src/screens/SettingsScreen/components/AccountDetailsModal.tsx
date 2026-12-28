/**
 * AccountDetailsModal — Kullanıcı Hesap Bilgileri, Telefon Yönetimi ve Bulut Durumu Modalı
 *
 * Kullanıcının ad, e-posta, telefon numarası, UID, hesap türü ve bulut eşitleme durumunu
 * modern kartlar, telefon düzenleme, kopyalama aksiyonları ve manuel eşitleme ile gösterir.
 */

import type React from 'react';
import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ToastAndroid,
  Platform,
  Share,
  TextInput,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { ClinicalButton } from '../../../components/common/ClinicalButton';
import { ModalSheet } from '../../../components/common/ModalSheet';
import type { ThemeColors } from '../../../contexts/ThemeContext';
import { getUserPhoneNumber, updateUserPhoneNumber } from '../../../services/caregiverService';
import {
  formatPhoneNumber,
  cleanPhoneNumber,
  isValidPhoneNumber,
} from '../../../utils/phoneHelpers';
import { MIN_FONT_SIZE, MIN_TOUCH_TARGET } from '../../../theme/a11y';
import { getMenuColors, MENU } from '../../../theme/menu';
import { spacing } from '../../../theme/tokens';
import { useAlert } from '../../../contexts/AlertContext';

interface AccountDetailsModalProps {
  visible: boolean;
  onClose: () => void;
  user: {
    uid?: string;
    email?: string | null;
    displayName?: string | null;
    photoURL?: string | null;
  } | null;
  isSyncing: boolean;
  lastSyncAt: string | null;
  /** Eşitleme rızası var mı? Yoksa "son eşitleme" yerine kapalı olduğu yazılır. */
  isCloudSyncOn: boolean;
  onSync: () => void;
  onLogout: () => void;
  onUpdateDisplayName?: (name: string) => Promise<void>;
  colors: ThemeColors;
  language: string;
}

export function AccountDetailsModal({
  visible,
  onClose,
  user,
  isSyncing,
  lastSyncAt,
  isCloudSyncOn,
  onSync,
  onLogout,
  onUpdateDisplayName,
  colors,
  language,
}: AccountDetailsModalProps) {
  const isTr = language === 'tr';
  const menu = getMenuColors(colors);
  const { showAlert } = useAlert();
  const [copiedUid, setCopiedUid] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState(false);

  // İsim Düzenleme Durumu
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [isSavingName, setIsSavingName] = useState(false);
  const [nameError, setNameError] = useState('');

  // Telefon durumu
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isEditingPhone, setIsEditingPhone] = useState(false);
  const [phoneInput, setPhoneInput] = useState('');
  const [isSavingPhone, setIsSavingPhone] = useState(false);
  const [phoneError, setPhoneError] = useState('');

  // Telefon numarasını yükle
  const loadPhone = useCallback(async () => {
    if (user?.uid) {
      const phone = await getUserPhoneNumber(user.uid);
      setPhoneNumber(phone || '');
    }
  }, [user?.uid]);

  useEffect(() => {
    if (visible) {
      if (user?.uid) {
        loadPhone();
      }
      setIsEditingPhone(false);
      setPhoneError('');
      setIsEditingName(false);
      setNameError('');
    }
  }, [visible, user?.uid, loadPhone]);

  const handleStartEditName = () => {
    setNameInput(user?.displayName || '');
    setNameError('');
    setIsEditingName(true);
  };

  const handleCancelEditName = () => {
    setIsEditingName(false);
    setNameInput('');
    setNameError('');
  };

  const handleSaveName = async () => {
    const trimmed = nameInput.trim();
    if (!trimmed) {
      setNameError(isTr ? 'Lütfen adınızı giriniz' : 'Please enter your name');
      return;
    }
    if (trimmed.length < 2) {
      setNameError(
        isTr ? 'Adınız en az 2 karakter olmalıdır' : 'Name must be at least 2 characters'
      );
      return;
    }

    setIsSavingName(true);
    setNameError('');

    try {
      if (onUpdateDisplayName) {
        await onUpdateDisplayName(trimmed);
      }
      setIsEditingName(false);
      const successMsg = isTr ? 'Adınız başarıyla güncellendi' : 'Name updated successfully';

      if (Platform.OS === 'android') {
        ToastAndroid.show(successMsg, ToastAndroid.SHORT);
      } else {
        showAlert({
          type: 'success',
          title: isTr ? 'Başarılı' : 'Success',
          message: successMsg,
        });
      }
    } catch (err: unknown) {
      const errMsg =
        err instanceof Error
          ? err.message
          : isTr
            ? 'Güncelleme başarısız oldu'
            : 'Failed to update';
      setNameError(errMsg);
    } finally {
      setIsSavingName(false);
    }
  };

  const handleCopyUid = async () => {
    if (user?.uid) {
      setCopiedUid(true);
      setTimeout(() => setCopiedUid(false), 2500);

      const msg = isTr ? `Kullanıcı UID kopyalandı: ${user.uid}` : `User UID copied: ${user.uid}`;

      if (Platform.OS === 'android') {
        ToastAndroid.show(msg, ToastAndroid.SHORT);
      } else {
        try {
          await Share.share({ message: user.uid, title: 'UID' });
        } catch {
          // ignore
        }
      }
    }
  };

  const handleCopyPhone = async () => {
    if (phoneNumber) {
      setCopiedPhone(true);
      setTimeout(() => setCopiedPhone(false), 2500);

      const formatted = formatPhoneNumber(phoneNumber);
      const msg = isTr ? `Telefon kopyalandı: ${formatted}` : `Phone copied: ${formatted}`;

      if (Platform.OS === 'android') {
        ToastAndroid.show(msg, ToastAndroid.SHORT);
      } else {
        try {
          await Share.share({ message: formatted, title: 'Telefon' });
        } catch {
          // ignore
        }
      }
    }
  };

  const handleStartEditPhone = () => {
    setPhoneInput(phoneNumber);
    setPhoneError('');
    setIsEditingPhone(true);
  };

  const handleCancelEditPhone = () => {
    setIsEditingPhone(false);
    setPhoneInput('');
    setPhoneError('');
  };

  const handleSavePhone = async () => {
    if (!user?.uid) return;

    const trimmed = phoneInput.trim();
    if (trimmed !== '' && !isValidPhoneNumber(trimmed)) {
      setPhoneError(
        isTr
          ? 'Geçerli bir telefon numarası giriniz (örn: 05XX XXX XX XX)'
          : 'Please enter a valid phone number (e.g. +90 5XX...)'
      );
      return;
    }

    setIsSavingPhone(true);
    setPhoneError('');

    try {
      const res = await updateUserPhoneNumber(user.uid, trimmed);
      if (res.success) {
        setPhoneNumber(cleanPhoneNumber(trimmed));
        setIsEditingPhone(false);
        const successMsg = isTr
          ? 'Telefon numarası kaydedildi'
          : 'Phone number updated successfully';

        if (Platform.OS === 'android') {
          ToastAndroid.show(successMsg, ToastAndroid.SHORT);
        } else {
          showAlert({
            type: 'success',
            title: isTr ? 'Başarılı' : 'Success',
            message: successMsg,
          });
        }
      } else {
        setPhoneError(res.error || (isTr ? 'Kayıt başarısız oldu' : 'Failed to save'));
      }
    } catch {
      setPhoneError(isTr ? 'Bir hata oluştu' : 'An error occurred');
    } finally {
      setIsSavingPhone(false);
    }
  };

  const formatSyncTime = (isoString: string | null) => {
    if (!isoString) return isTr ? 'Henüz eşitlenmedi' : 'Not synced yet';
    try {
      const date = new Date(isoString);
      return date.toLocaleTimeString(isTr ? 'tr-TR' : 'en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    } catch {
      return isoString;
    }
  };

  const formattedDisplayPhone = phoneNumber ? formatPhoneNumber(phoneNumber) : '';

  /** Bilgi satırı: tek ton ikon, üstte ad, altta değer; sağda isteğe bağlı eylem. */
  const infoRow = (
    icon: string,
    label: string,
    value: string,
    trailing?: React.ReactNode,
    muted = false
  ) => (
    <View style={[styles.infoRow, { borderTopColor: menu.hairline }]}>
      <Ionicons name={icon as never} size={MENU.icon.row} color={menu.icon} />
      <View style={styles.infoTexts}>
        <Text style={[styles.infoLabel, { color: menu.secondaryText }]}>{label}</Text>
        <Text style={[styles.infoValue, { color: muted ? menu.secondaryText : menu.label }]}>
          {value}
        </Text>
      </View>
      {trailing}
    </View>
  );

  const iconAction = (icon: string, label: string, onPress: () => void) => (
    <TouchableOpacity
      onPress={onPress}
      style={styles.iconAction}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Ionicons name={icon as never} size={MENU.icon.header} color={menu.icon} />
    </TouchableOpacity>
  );

  const fieldError = (message: string) =>
    message ? (
      <View style={styles.errorRow}>
        <Ionicons name="alert-circle-outline" size={MENU.icon.glyph + 2} color={menu.danger} />
        <Text style={[styles.errorText, { color: menu.danger }]}>{message}</Text>
      </View>
    ) : null;

  const inputStyle = (hasError: boolean) => [
    styles.input,
    {
      color: menu.label,
      borderColor: hasError ? menu.danger : menu.outline,
      backgroundColor: colors.inputBackground,
    },
  ];

  return (
    <ModalSheet
      visible={visible}
      title={isTr ? 'Hesap bilgileri' : 'Account details'}
      onClose={onClose}
      closeLabel={isTr ? 'Kapat' : 'Close'}
      scrollable
    >
      <View style={styles.profile}>
        {user?.photoURL ? (
          <Image source={{ uri: user.photoURL }} style={styles.avatar} />
        ) : (
          <View style={[styles.avatar, styles.avatarPlaceholder, { backgroundColor: menu.tray }]}>
            <Text style={[styles.avatarLetter, { color: menu.label }]}>
              {(user?.displayName || user?.email || 'U').charAt(0).toUpperCase()}
            </Text>
          </View>
        )}

        {!isEditingName ? (
          <TouchableOpacity
            onPress={handleStartEditName}
            style={styles.nameRow}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={isTr ? 'Adı düzenle' : 'Edit name'}
          >
            <Text style={[styles.displayName, { color: menu.label }]}>
              {user?.displayName || (isTr ? 'Kullanıcı' : 'User')}
            </Text>
            <Ionicons name="pencil" size={MENU.icon.glyph + 2} color={menu.icon} />
          </TouchableOpacity>
        ) : (
          <View style={styles.editForm}>
            <Text style={[styles.infoLabel, { color: menu.secondaryText }]}>
              {isTr ? 'Adınızı değiştirin' : 'Change your name'}
            </Text>
            <View style={styles.inputRow}>
              <TextInput
                style={[inputStyle(!!nameError), styles.inputFlex]}
                value={nameInput}
                onChangeText={text => {
                  setNameInput(text);
                  if (nameError) setNameError('');
                }}
                placeholder={isTr ? 'Örn: Enes Demir' : 'e.g. Enes Demir'}
                placeholderTextColor={menu.secondaryText}
                accessibilityLabel={isTr ? 'Adınız' : 'Your name'}
                autoFocus
                maxLength={40}
                returnKeyType="done"
                onSubmitEditing={handleSaveName}
              />
              {nameInput.length > 0
                ? iconAction('close-circle-outline', isTr ? 'Adı temizle' : 'Clear name', () =>
                    setNameInput('')
                  )
                : null}
            </View>

            {fieldError(nameError)}

            <View style={styles.formActions}>
              <ClinicalButton
                title={isTr ? 'Vazgeç' : 'Cancel'}
                variant="secondary"
                onPress={handleCancelEditName}
                disabled={isSavingName}
                style={styles.formAction}
              />
              <ClinicalButton
                title={isTr ? 'Kaydet' : 'Save'}
                onPress={handleSaveName}
                loading={isSavingName}
                style={styles.formAction}
              />
            </View>
          </View>
        )}

        <Text style={[styles.secondary, { color: menu.secondaryText }]}>
          {user?.email || (isTr ? 'E-posta belirtilmemiş' : 'No email')}
        </Text>
        <Text style={[styles.secondary, { color: menu.secondaryText }]}>
          {isTr ? 'Doğrulanmış hesap' : 'Verified account'}
        </Text>
      </View>

      {!isEditingPhone ? (
        infoRow(
          'call-outline',
          isTr ? 'Telefon numarası (bakıcı araması için)' : 'Phone number (for caregiver calls)',
          formattedDisplayPhone ||
            (isTr
              ? 'Numara eklenmedi. Bakıcınız sizi arayabilsin diye ekleyin.'
              : 'No phone added'),
          formattedDisplayPhone ? (
            <>
              {iconAction(
                copiedPhone ? 'checkmark' : 'copy-outline',
                isTr ? 'Numarayı kopyala' : 'Copy number',
                handleCopyPhone
              )}
              {iconAction(
                'pencil',
                isTr ? 'Numarayı düzenle' : 'Edit number',
                handleStartEditPhone
              )}
            </>
          ) : (
            <ClinicalButton
              title={isTr ? 'Ekle' : 'Add'}
              variant="secondary"
              size="sm"
              icon="add"
              onPress={handleStartEditPhone}
            />
          ),
          !formattedDisplayPhone
        )
      ) : (
        <View style={[styles.editForm, styles.phoneForm, { borderTopColor: menu.hairline }]}>
          <Text style={[styles.formTitle, { color: menu.label }]}>
            {isTr ? 'Telefon numarasını güncelle' : 'Update phone number'}
          </Text>
          <Text style={[styles.secondary, styles.formHint, { color: menu.secondaryText }]}>
            {isTr
              ? 'Acil durumda ve doz kaçırıldığında bakıcılarınızın sizi doğrudan arayabilmesi için numaranızı girin.'
              : 'Enter your phone so caregivers can call you directly during emergencies or missed doses.'}
          </Text>

          <TextInput
            style={inputStyle(!!phoneError)}
            value={phoneInput}
            onChangeText={text => {
              setPhoneInput(text);
              if (phoneError) setPhoneError('');
            }}
            placeholder={isTr ? 'Örn: 0555 123 45 67 veya +90...' : 'e.g. +90 555 123 45 67'}
            placeholderTextColor={menu.secondaryText}
            accessibilityLabel={isTr ? 'Telefon numarası' : 'Phone number'}
            keyboardType="phone-pad"
            autoFocus
          />

          {phoneInput.trim() !== '' && (
            <Text style={[styles.secondary, styles.formHint, { color: menu.secondaryText }]}>
              {isTr ? 'Yazılışı: ' : 'Preview: '}
              <Text style={[styles.previewValue, { color: menu.label }]}>
                {formatPhoneNumber(phoneInput)}
              </Text>
            </Text>
          )}

          {fieldError(phoneError)}

          <View style={styles.formActions}>
            <ClinicalButton
              title={isTr ? 'Vazgeç' : 'Cancel'}
              variant="secondary"
              onPress={handleCancelEditPhone}
              disabled={isSavingPhone}
              style={styles.formAction}
            />
            <ClinicalButton
              title={isTr ? 'Kaydet' : 'Save'}
              onPress={handleSavePhone}
              loading={isSavingPhone}
              style={styles.formAction}
            />
          </View>
        </View>
      )}

      {infoRow(
        'finger-print-outline',
        isTr ? 'Kullanıcı kimliği (UID)' : 'User ID (UID)',
        user?.uid || '-',
        iconAction(
          copiedUid ? 'checkmark' : 'copy-outline',
          copiedUid
            ? isTr
              ? 'Kullanıcı kimliği kopyalandı'
              : 'User ID copied'
            : isTr
              ? 'Kullanıcı kimliğini kopyala'
              : 'Copy user ID',
          handleCopyUid
        )
      )}

      {infoRow(
        'cloud-done-outline',
        isTr ? 'Bulut eşitleme durumu' : 'Cloud sync status',
        !isCloudSyncOn
          ? isTr
            ? 'Kapalı: veriler yalnız bu telefonda'
            : 'Off: data only on this phone'
          : isSyncing
            ? isTr
              ? 'Eşitleniyor…'
              : 'Syncing…'
            : isTr
              ? `Son eşitleme: ${formatSyncTime(lastSyncAt)}`
              : `Last synced: ${formatSyncTime(lastSyncAt)}`
      )}

      {infoRow(
        'shield-checkmark-outline',
        isTr ? 'Giriş sağlayıcısı' : 'Sign-in provider',
        user?.photoURL?.includes('google') || user?.email?.includes('gmail')
          ? 'Google Sign-In (OAuth 2.0)'
          : 'Firebase Secure Auth'
      )}

      <View style={styles.actions}>
        <ClinicalButton
          title={isTr ? 'Bulutla şimdi eşitle' : 'Sync to cloud now'}
          icon="cloud-upload-outline"
          onPress={onSync}
          loading={isSyncing}
        />
        <ClinicalButton
          title={isTr ? 'Oturumu kapat' : 'Sign out'}
          variant="secondary"
          icon="log-out-outline"
          onPress={onLogout}
        />
      </View>
    </ModalSheet>
  );
}

const AVATAR_SIZE = 72;

const styles = StyleSheet.create({
  profile: {
    alignItems: 'center',
    gap: spacing.xs,
    paddingBottom: spacing.lg,
  },
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    marginBottom: spacing.sm,
  },
  avatarPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: {
    fontSize: 28,
    fontWeight: '700',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: MIN_TOUCH_TARGET,
  },
  displayName: {
    flexShrink: 1,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700',
  },
  secondary: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    textAlign: 'center',
  },
  formHint: {
    textAlign: 'left',
  },
  editForm: {
    alignSelf: 'stretch',
    gap: spacing.sm,
  },
  phoneForm: {
    borderTopWidth: 1,
    paddingVertical: spacing.md,
  },
  formTitle: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    minHeight: MIN_TOUCH_TARGET,
    borderWidth: 1,
    borderRadius: MENU.radius.action,
    paddingHorizontal: spacing.md,
    fontSize: 16,
  },
  inputFlex: {
    flex: 1,
  },
  previewValue: {
    fontWeight: '700',
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
  },
  errorText: {
    flex: 1,
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
  },
  formActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  formAction: {
    flex: 1,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: MENU.row.list,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
  },
  infoTexts: {
    flex: 1,
  },
  infoLabel: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
  },
  infoValue: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  iconAction: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    gap: spacing.sm,
    paddingTop: spacing.md,
  },
});
