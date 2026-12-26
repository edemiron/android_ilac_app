import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { MedicineAutocompleteResult } from '../../types';
import { AutocompleteState } from '../../types/addMedicine.types';
import { ThemeColors } from '../../contexts/ThemeContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { MIN_FONT_SIZE, MIN_TOUCH_TARGET } from '../../theme/a11y';
import { getMenuColors, MENU } from '../../theme/menu';

interface Props {
  value: string;
  onChangeText: (text: string) => void;
  onFocus: () => void;
  onBlur: () => void;
  autocompleteState: AutocompleteState;
  onSelectAutocomplete: (item: MedicineAutocompleteResult) => void;
  label: string;
  placeholder: string;
  colors: ThemeColors;
  /** Barkod ikonu input sağında gösterilsin mi (sadece Ekle modunda) */
  showBarcodeIcon?: boolean;
  /** Barkod ikonu tıklanınca çağrılır */
  onScanPress?: () => void;
  /** Barkod zaten tarandı mı (ikon yeşile döner) */
  barcodeScanned?: boolean;
  /** Kutu fotoğrafı / AI tarama ikonu gösterilsin mi */
  showPhotoIcon?: boolean;
  /** Kutu fotoğrafı AI tarama tıklanınca çağrılır */
  onPhotoScanPress?: () => void;
  /** Fotoğraf AI analizi devam ediyor mu */
  isAnalyzingPhoto?: boolean;
  /** Sesli asistan ikonu gösterilsin mi */
  showVoiceIcon?: boolean;
  /** Sesli asistan tıklanınca çağrılır */
  onVoicePress?: () => void;
}

export function MedicineNameInput({
  value,
  onChangeText,
  onFocus,
  onBlur,
  autocompleteState,
  onSelectAutocomplete,
  label,
  placeholder,
  colors,
  showBarcodeIcon,
  onScanPress,
  barcodeScanned,
  showPhotoIcon,
  onPhotoScanPress,
  isAnalyzingPhoto,
  showVoiceIcon = true,
  onVoicePress,
}: Props) {
  const styles = createStyles(colors);
  const menu = getMenuColors(colors);
  const isTr = useLanguage().language === 'tr';
  // Hızlı eylem düğmeleri tek ton: renk yalnız durumu (barkod okundu) değil biçimi değiştirir.
  const quickActionStyle = [styles.iconBtn, { backgroundColor: menu.headerAction }];
  // Autocomplete kapanmasini 200ms geciktiriyoruz ki kullanici bir secenegi tiklayabilsin.
  // Unmount sonrasi tiklama olursa setState-on-unmount uyarisi vermesin diye ref ile takip.
  const blurTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (blurTimeoutRef.current) {
        clearTimeout(blurTimeoutRef.current);
        blurTimeoutRef.current = null;
      }
    };
  }, []);

  const handleChangeText = (text: string) => {
    onChangeText(text);
    if (text.length >= 2) {
      onFocus();
    }
  };

  const handleBlur = () => {
    if (blurTimeoutRef.current) {
      clearTimeout(blurTimeoutRef.current);
    }
    blurTimeoutRef.current = setTimeout(() => {
      blurTimeoutRef.current = null;
      onBlur();
    }, 200);
  };

  const renderAutocompleteItem = ({ item }: { item: MedicineAutocompleteResult }) => {
    const subtitle = [item.dosage, item.manufacturer].filter(Boolean).join(' • ');
    return (
      <TouchableOpacity
        style={[styles.autocompleteItem, { borderBottomColor: menu.hairline }]}
        onPress={() => onSelectAutocomplete(item)}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={subtitle ? `${item.name}, ${subtitle}` : item.name}
      >
        <View style={styles.autocompleteItemContent}>
          <Text style={styles.autocompleteItemName}>{item.name}</Text>
          {subtitle ? <Text style={styles.autocompleteItemDosage}>{subtitle}</Text> : null}
        </View>
        <Text style={styles.matchScore}>{item.matchScore}%</Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.inputGroup}>
      <Text style={styles.label}>{label} *</Text>
      <View style={styles.autocompleteContainer}>
        <View style={styles.inputRow}>
          <View style={styles.inputWrapper}>
            <TextInput
              style={[
                styles.input,
                (showBarcodeIcon || showPhotoIcon || (showVoiceIcon && onVoicePress)) &&
                  styles.inputWithIcon,
                value.length > 0 && styles.inputWithClear,
              ]}
              value={value}
              onChangeText={handleChangeText}
              onFocus={onFocus}
              onBlur={handleBlur}
              placeholder={placeholder}
              placeholderTextColor={colors.placeholder}
            />
            {value.length > 0 && (
              <TouchableOpacity
                style={styles.clearBtn}
                onPress={() => {
                  onChangeText('');
                  onBlur();
                }}
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityLabel={isTr ? 'Yazıyı temizle' : 'Clear text'}
                accessibilityRole="button"
              >
                <Ionicons name="close-circle" size={20} color={menu.icon} />
              </TouchableOpacity>
            )}
          </View>
          {showVoiceIcon && onVoicePress && (
            <TouchableOpacity
              style={quickActionStyle}
              onPress={onVoicePress}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={isTr ? 'Cümleyle ilaç ekle' : 'Add medicine by sentence'}
            >
              {/* v1.7.4: mikrofon ikonu → kalem. Konuşma tanıma yok; bu buton
                  "cümleyle yazarak ekle" modalını açıyor. */}
              <Ionicons name="create-outline" size={MENU.icon.row} color={menu.icon} />
            </TouchableOpacity>
          )}
          {showPhotoIcon && onPhotoScanPress && (
            <TouchableOpacity
              style={quickActionStyle}
              onPress={onPhotoScanPress}
              disabled={isAnalyzingPhoto}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={isTr ? 'İlaç kutusunu fotoğrafla' : 'Photograph the medicine box'}
            >
              {isAnalyzingPhoto ? (
                <ActivityIndicator size="small" color={menu.icon} />
              ) : (
                <Ionicons name="camera-outline" size={MENU.icon.row} color={menu.icon} />
              )}
            </TouchableOpacity>
          )}
          {showBarcodeIcon && onScanPress && (
            <TouchableOpacity
              style={quickActionStyle}
              onPress={onScanPress}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={
                barcodeScanned
                  ? isTr
                    ? 'Barkod okundu, tekrar tara'
                    : 'Barcode read, scan again'
                  : isTr
                    ? 'Barkod tara'
                    : 'Scan barcode'
              }
            >
              <Ionicons
                name={barcodeScanned ? 'checkmark-circle' : 'barcode-outline'}
                size={MENU.icon.row}
                color={barcodeScanned ? menu.eyeFill : menu.icon}
              />
            </TouchableOpacity>
          )}
        </View>

        {autocompleteState.isLoading && (
          <View style={styles.autocompleteLoading}>
            <ActivityIndicator size="small" color={colors.primary} />
          </View>
        )}

        {autocompleteState.showAutocomplete && autocompleteState.results.length > 0 && (
          <View style={styles.autocompleteDropdown}>
            <View style={styles.autocompleteHeader}>
              <Ionicons name="sparkles-outline" size={MENU.icon.glyph} color={menu.icon} />
              <Text style={[styles.autocompleteHeaderText, { color: menu.secondaryText }]}>
                TİTCK ilaç önerileri
              </Text>
            </View>
            <FlatList
              data={autocompleteState.results}
              renderItem={renderAutocompleteItem}
              keyExtractor={item => item.id}
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled
              style={styles.autocompleteList}
            />
          </View>
        )}
      </View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    inputGroup: {
      marginTop: 20,
    },
    label: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.text,
      marginBottom: 8,
    },
    inputRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    inputWrapper: {
      flex: 1,
      position: 'relative',
      justifyContent: 'center',
    },
    input: {
      width: '100%',
      backgroundColor: colors.card,
      borderRadius: 16,
      paddingHorizontal: 16,
      paddingVertical: 14,
      fontSize: 16,
      color: colors.text,
      borderWidth: 1,
      borderColor: colors.border,
    },
    inputWithClear: {
      paddingRight: MIN_TOUCH_TARGET,
    },
    // Gerçek kap 48x48dp (28x40 idi); ikon (20dp) ortada, eski konumunda kalır.
    clearBtn: {
      position: 'absolute',
      right: 0,
      height: MIN_TOUCH_TARGET,
      width: MIN_TOUCH_TARGET,
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 2,
    },
    inputWithIcon: {
      // extra right padding when icon present — handled via Row gap
    },
    iconBtn: {
      width: 48,
      height: 48,
      borderRadius: MENU.radius.action,
      alignItems: 'center',
      justifyContent: 'center',
    },
    autocompleteContainer: {
      position: 'relative',
    },
    autocompleteLoading: {
      position: 'absolute',
      right: 16,
      top: 14,
    },
    autocompleteDropdown: {
      backgroundColor: getMenuColors(colors).groupSurface,
      borderRadius: MENU.radius.group,
      borderWidth: 1,
      borderColor: getMenuColors(colors).hairline,
      marginTop: 8,
      maxHeight: 230,
      overflow: 'hidden',
    },
    autocompleteHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderBottomWidth: 1,
      borderBottomColor: getMenuColors(colors).hairline,
    },
    autocompleteHeaderText: {
      fontSize: MIN_FONT_SIZE,
      fontWeight: '600',
    },
    autocompleteList: {
      maxHeight: 180,
    },
    autocompleteItem: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
      paddingHorizontal: 14,
      paddingVertical: 10,
      minHeight: MENU.row.sheet,
      borderBottomWidth: 1,
    },
    autocompleteItemContent: {
      flex: 1,
    },
    autocompleteItemName: {
      fontSize: 16,
      lineHeight: 22,
      fontWeight: '500',
      color: colors.text,
    },
    autocompleteItemDosage: {
      fontSize: MIN_FONT_SIZE,
      marginTop: 2,
      color: colors.textSecondary,
    },
    matchScore: {
      fontSize: MIN_FONT_SIZE,
      fontWeight: '600',
      color: colors.textSecondary,
    },
  });
