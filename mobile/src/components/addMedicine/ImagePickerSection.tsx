import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { ThemeColors } from '../../contexts/ThemeContext';
import { useAlert } from '../../contexts/AlertContext';
import { createScopedLogger } from '../../utils/logger';
import { getMenuColors, MENU } from '../../theme/menu';
import { ClinicalButton } from '../common/ClinicalButton';

const log = createScopedLogger('ImagePickerSection');

interface ImagePickerSectionProps {
  imageUri?: string;
  onImageChange: (uri?: string) => void;
  label: string;
  colors: ThemeColors;
  language: 'tr' | 'en';
}

export const ImagePickerSection: React.FC<ImagePickerSectionProps> = ({
  imageUri,
  onImageChange,
  label,
  colors,
  language,
}) => {
  const { showError } = useAlert();
  const menu = getMenuColors(colors);

  const handlePickImage = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (permissionResult.granted === false) {
        showError(
          language === 'tr' ? 'İzin Gerekli' : 'Permission Required',
          language === 'tr'
            ? 'Galeriye erişim izni vermelisiniz.'
            : 'You need to grant camera roll permissions.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.5,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        onImageChange(result.assets[0].uri);
      }
    } catch (error) {
      log.error('Error picking image', error);
    }
  };

  const handleTakePhoto = async () => {
    try {
      const permissionResult = await ImagePicker.requestCameraPermissionsAsync();

      if (permissionResult.granted === false) {
        showError(
          language === 'tr' ? 'İzin Gerekli' : 'Permission Required',
          language === 'tr'
            ? 'Kameraya erişim izni vermelisiniz.'
            : 'You need to grant camera permissions.'
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.5,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        onImageChange(result.assets[0].uri);
      }
    } catch (error) {
      log.error('Error taking photo', error);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      <View style={[styles.pickerContainer, { backgroundColor: colors.background }]}>
        {imageUri ? (
          <View style={styles.imageWrapper}>
            <Image source={{ uri: imageUri }} style={styles.image} />
            {/* Gerçek dokunma kabı 48dp; görsel daire 32dp, fotoğrafın üstünde tema yüzeyiyle okunur. */}
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={language === 'tr' ? 'Fotoğrafı kaldır' : 'Remove photo'}
              style={styles.removeTarget}
              onPress={() => onImageChange(undefined)}
            >
              <View style={[styles.removeButton, { backgroundColor: menu.headerAction }]}>
                <Ionicons name="close" size={MENU.icon.glyph + 2} color={menu.label} />
              </View>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.buttonsRow}>
            <ClinicalButton
              title={language === 'tr' ? 'Fotoğraf çek' : 'Take photo'}
              variant="secondary"
              icon="camera-outline"
              onPress={handleTakePhoto}
              style={styles.actionButton}
            />
            <ClinicalButton
              title={language === 'tr' ? 'Galeriden seç' : 'Choose from gallery'}
              variant="secondary"
              icon="images-outline"
              onPress={handlePickImage}
              style={styles.actionButton}
            />
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  pickerContainer: {
    padding: 16,
    borderRadius: MENU.radius.tile,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageWrapper: {
    position: 'relative',
    width: 120,
    height: 120,
    borderRadius: 60,
  },
  image: {
    width: 120,
    height: 120,
    borderRadius: 60,
  },
  removeTarget: {
    position: 'absolute',
    top: -8,
    right: -8,
    width: MENU.row.touch,
    height: MENU.row.touch,
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    width: '100%',
  },
  actionButton: {
    flexGrow: 1,
    flexBasis: '45%',
  },
});
