/**
 * MedicinePhotoChip — Eklenen İlaç Kutusu Fotoğrafı Önizleme ve Yönetim Çipi
 *
 * Kullanıcı kamera veya galeriden ilaç kutusu fotoğrafı eklediğinde
 * form içinde kompakt, şık bir görsel kart ve silme butonu sunar.
 */

import { useState } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import { AppModal } from '../common/AppModal';
import type { ThemeColors } from '../../contexts/ThemeContext';
import { MIN_FONT_SIZE, MIN_TOUCH_TARGET } from '../../theme/a11y';
import { getMenuColors, MENU } from '../../theme/menu';
import { ConfirmDialog } from '../common/ConfirmDialog';

interface Props {
  imageUri?: string;
  onRemovePhoto: () => void;
  colors: ThemeColors;
  language: 'tr' | 'en';
}

export function MedicinePhotoChip({ imageUri, onRemovePhoto, colors, language }: Props) {
  const isTr = language === 'tr';
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const menu = getMenuColors(colors);

  if (!imageUri) return null;

  const handleConfirmRemove = () => {
    ReactNativeHapticFeedback.trigger('impactLight');
    setIsConfirmOpen(true);
  };

  return (
    <>
      <View
        style={[
          styles.chipContainer,
          { backgroundColor: colors.background, borderColor: menu.hairline },
        ]}
      >
        <TouchableOpacity
          style={styles.thumbnailButton}
          onPress={() => setIsPreviewOpen(true)}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={isTr ? 'Kutu fotoğrafını büyüt' : 'Enlarge photo'}
        >
          <Image
            source={{ uri: imageUri }}
            style={[styles.thumbnail, { backgroundColor: menu.headerAction }]}
          />
          <View style={styles.infoWrapper}>
            <View style={styles.labelRow}>
              <Ionicons
                name="image-outline"
                size={MENU.icon.glyph}
                color={menu.icon}
                style={{ marginRight: 4 }}
              />
              <Text style={[styles.photoLabel, { color: menu.label }]}>
                {isTr ? 'Kutu fotoğrafı eklendi' : 'Photo attached'}
              </Text>
            </View>
            <Text style={[styles.tapHint, { color: menu.secondaryText }]}>
              {isTr ? 'Büyütmek için dokunun' : 'Tap to enlarge'}
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.removeBtn, { backgroundColor: colors.card }]}
          onPress={handleConfirmRemove}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel={isTr ? 'Fotoğrafı sil' : 'Delete photo'}
        >
          <Ionicons name="trash-outline" size={MENU.icon.row} color={colors.error} />
        </TouchableOpacity>
      </View>

      <ConfirmDialog
        visible={isConfirmOpen}
        title={isTr ? 'Fotoğrafı kaldır' : 'Remove photo'}
        message={
          isTr
            ? 'Eklenen ilaç kutusu fotoğrafını kaldırmak istiyor musunuz?'
            : 'Do you want to remove the attached photo?'
        }
        confirmLabel={isTr ? 'Kaldır' : 'Remove'}
        cancelLabel={isTr ? 'Vazgeç' : 'Cancel'}
        destructive
        onConfirm={() => {
          ReactNativeHapticFeedback.trigger('notificationWarning');
          onRemovePhoto();
        }}
        onClose={() => setIsConfirmOpen(false)}
      />

      {/* Tam Ekran Önizleme Modalı */}
      <AppModal
        visible={isPreviewOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsPreviewOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalCloseBtn}
            onPress={() => setIsPreviewOpen(false)}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={isTr ? 'Önizlemeyi kapat' : 'Close preview'}
          >
            <Ionicons name="close-circle" size={36} color="#FFFFFF" />
          </TouchableOpacity>
          <Image source={{ uri: imageUri }} style={styles.fullImage} resizeMode="contain" />
        </View>
      </AppModal>
    </>
  );
}

const styles = StyleSheet.create({
  chipContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 8,
    borderRadius: MENU.radius.tile,
    borderWidth: 1,
    marginTop: 12,
    marginBottom: 4,
  },
  thumbnailButton: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  thumbnail: {
    width: 44,
    height: 44,
    borderRadius: 10,
  },
  infoWrapper: {
    marginLeft: 10,
    flex: 1,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  photoLabel: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '600',
  },
  tapHint: {
    fontSize: MIN_FONT_SIZE,
    marginTop: 2,
  },
  // Gerçek dokunma kabı 48x48dp (eskiden ~34dp).
  removeBtn: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: MENU.radius.action,
    marginLeft: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.92)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalCloseBtn: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 10,
    minWidth: MIN_TOUCH_TARGET,
    minHeight: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullImage: {
    width: '100%',
    height: '80%',
  },
});
