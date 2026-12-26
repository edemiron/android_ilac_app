import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Text } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import type { ThemeColors } from '../../../contexts/ThemeContext';
import type {
  Medicine,
  MedicineForm,
  MedicineAutocompleteResult,
  FoodInteractionType,
} from '../../../types';
import type { AutocompleteState } from '../../../types/addMedicine.types';
import type { DuplicateTherapyWarning } from '../../../utils/clinicalSafetyEngine';
import { MIN_FONT_SIZE, MIN_TOUCH_TARGET } from '../../../theme/a11y';
import { getMenuColors, MENU } from '../../../theme/menu';
import {
  fetchTitckOfficialPdfUrl,
  openInAppProspectusUrl,
} from '../../../services/titckProspectusService';
import {
  MedicineNameInput,
  DosageInput,
  DrugInteractionWarningBanner,
  MedicinePhotoChip,
  FoodInteractionBadgeList,
  DuplicateTherapyBanner,
} from '../../../components/addMedicine';
import { SettingRow } from '../../../components/settings/SettingRow';
import { ClinicalButton } from '../../../components/common/ClinicalButton';

interface BasicInfoCardProps {
  name: string;
  onChangeName: (text: string) => void;
  onNameFocus: () => void;
  onNameBlur: () => void;
  autocompleteState: AutocompleteState;
  onSelectAutocomplete: (item: MedicineAutocompleteResult) => void;
  isEditing: boolean;
  onScanBarcode: () => void;
  barcodeScanned: boolean;
  onScanPhotoBox: () => void;
  isAnalyzingPhoto: boolean;
  onVoicePress?: () => void;
  onOpenERecetePress?: () => void;
  onBatchImportPress?: () => void;
  foodInteractions?: FoodInteractionType[];
  duplicateWarning?: DuplicateTherapyWarning | null;
  titckKubKtUrl?: string;
  imageUri?: string;
  onRemovePhoto?: () => void;
  dosageAmount: string;
  medicineForm: MedicineForm;
  onDosageAmountChange: (amount: string) => void;
  onMedicineFormChange: (form: MedicineForm) => void;
  medicines: Medicine[];
  colors: ThemeColors;
  language: 'tr' | 'en';
  labelMedicineName: string;
  placeholderMedicineName: string;
  labelDosage: string;
  badgeText?: string;
  onDismissBadge?: () => void;
}

export function BasicInfoCard({
  name,
  onChangeName,
  onNameFocus,
  onNameBlur,
  autocompleteState,
  onSelectAutocomplete,
  isEditing,
  onScanBarcode,
  barcodeScanned,
  onScanPhotoBox,
  isAnalyzingPhoto,
  onVoicePress,
  onOpenERecetePress,
  onBatchImportPress,
  foodInteractions = [],
  duplicateWarning = null,
  titckKubKtUrl,
  imageUri,
  onRemovePhoto,
  dosageAmount,
  medicineForm,
  onDosageAmountChange,
  onMedicineFormChange,
  medicines,
  colors,
  language,
  labelMedicineName,
  placeholderMedicineName,
  labelDosage,
  badgeText,
  onDismissBadge,
}: BasicInfoCardProps) {
  const [isLoadingPdf, setIsLoadingPdf] = useState(false);
  const menu = getMenuColors(colors);

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      {/* E-Reçete ve çoklu ilaç hızlı eylemleri: tek ton ayar satırları */}
      {!isEditing && (onOpenERecetePress || onBatchImportPress) && (
        <View
          style={[
            styles.quickActionsGroup,
            { backgroundColor: menu.groupSurface, borderColor: menu.hairline },
          ]}
        >
          {/* Satırların kendi üst ayırıcısı grup kenarında gizlenir. */}
          <View style={styles.quickActionsBody}>
            {onOpenERecetePress && (
              <SettingRow
                icon="document-text"
                label={
                  language === 'tr' ? 'E-Reçete ile otomatik ekle' : 'Import from e-prescription'
                }
                description={
                  language === 'tr'
                    ? 'SMS veya reçete kodunu yapıştırın'
                    : 'Paste SMS or prescription code'
                }
                onPress={onOpenERecetePress}
                showChevron
              />
            )}

            {onBatchImportPress && (
              <SettingRow
                icon="camera"
                label={
                  language === 'tr'
                    ? 'Çoklu kutu veya reçeteyi AI ile tara'
                    : 'Scan multiple boxes or prescriptions with AI'
                }
                description={
                  language === 'tr'
                    ? 'Birden fazla ilacı tek seferde listeye aktarın'
                    : 'Import multiple boxes or prescription at once'
                }
                onPress={onBatchImportPress}
                showChevron
              />
            )}
          </View>
        </View>
      )}

      <MedicineNameInput
        value={name}
        onChangeText={onChangeName}
        onFocus={onNameFocus}
        onBlur={onNameBlur}
        autocompleteState={autocompleteState}
        onSelectAutocomplete={onSelectAutocomplete}
        label={labelMedicineName}
        placeholder={placeholderMedicineName}
        colors={colors}
        showBarcodeIcon={!isEditing}
        onScanPress={onScanBarcode}
        barcodeScanned={barcodeScanned}
        showPhotoIcon={!isEditing}
        onPhotoScanPress={onScanPhotoBox}
        isAnalyzingPhoto={isAnalyzingPhoto}
        showVoiceIcon={!isEditing}
        onVoicePress={onVoicePress}
      />

      {/* Akıllı Barkod / Klinik Çıkarım Rozeti */}
      {badgeText ? (
        <View
          style={[
            styles.smartDeductionBadge,
            { backgroundColor: colors.background, borderColor: menu.hairline },
          ]}
        >
          <View style={styles.badgeLeft}>
            <Ionicons
              name="sparkles-outline"
              size={MENU.icon.glyph}
              color={menu.icon}
              style={styles.badgeIcon}
            />
            <Text style={[styles.badgeText, { color: menu.label }]}>{badgeText}</Text>
          </View>
          {onDismissBadge ? (
            <TouchableOpacity
              onPress={onDismissBadge}
              style={styles.badgeClose}
              accessibilityRole="button"
              accessibilityLabel={
                language === 'tr'
                  ? 'Akıllı çıkarım bildirimini kapat'
                  : 'Dismiss smart deduction badge'
              }
            >
              <Ionicons name="close-circle" size={20} color={menu.icon} />
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}

      {/* Eklenen kutu fotoğrafı varsa önizleme ve silme çipi */}
      {imageUri && onRemovePhoto ? (
        <MedicinePhotoChip
          imageUri={imageUri}
          onRemovePhoto={onRemovePhoto}
          colors={colors}
          language={language}
        />
      ) : null}

      {/* Mükerrer Tedavi (Çift Doz) Uyarısı */}
      <DuplicateTherapyBanner warning={duplicateWarning} colors={colors} language={language} />

      {/* Gıda - İlaç Etkileşim Rozetleri */}
      <FoodInteractionBadgeList
        interactions={foodInteractions}
        colors={colors}
        language={language}
      />

      {/* TİTCK Resmi KÜB/KT Prospektüs Butonu */}
      {name.trim().length >= 3 && (
        <ClinicalButton
          title={
            isLoadingPdf
              ? language === 'tr'
                ? 'Resmi PDF açılıyor...'
                : 'Opening official PDF...'
              : language === 'tr'
                ? 'Resmi TİTCK kullanma talimatı (KÜB/KT PDF)'
                : 'Official TİTCK prospectus (PIL PDF)'
          }
          variant="secondary"
          size="sm"
          icon="document-text-outline"
          fullWidth
          disabled={isLoadingPdf}
          style={styles.titckButton}
          textStyle={[styles.titckButtonText, { color: colors.primaryText }]}
          onPress={async () => {
            setIsLoadingPdf(true);
            try {
              const result = await fetchTitckOfficialPdfUrl(name);
              const targetUrl =
                result.ktPdfUrl || result.kubPdfUrl || result.fallbackUrl || titckKubKtUrl;
              if (targetUrl) {
                await openInAppProspectusUrl(targetUrl, colors.primary);
              }
            } catch (_) {
              if (titckKubKtUrl) {
                await openInAppProspectusUrl(titckKubKtUrl, colors.primary);
              }
            } finally {
              setIsLoadingPdf(false);
            }
          }}
        />
      )}

      <DosageInput
        dosageAmount={dosageAmount}
        medicineForm={medicineForm}
        onAmountChange={onDosageAmountChange}
        onFormChange={onMedicineFormChange}
        label={labelDosage}
        colors={colors}
        language={language}
      />

      <DrugInteractionWarningBanner currentName={name} existingMedicines={medicines} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 14,
    paddingTop: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    zIndex: 100,
  },
  titckButton: {
    marginTop: 8,
    marginBottom: 4,
  },
  titckButtonText: {
    flexShrink: 1,
    textAlign: 'center',
    fontSize: MIN_FONT_SIZE,
    fontWeight: '600',
  },
  quickActionsGroup: {
    borderRadius: MENU.radius.group,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 12,
  },
  quickActionsBody: {
    marginTop: -1,
  },
  smartDeductionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: MENU.radius.tile,
    borderWidth: 1,
    marginTop: 8,
    marginBottom: 6,
  },
  badgeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  badgeIcon: {
    marginRight: 8,
  },
  badgeText: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '600',
    flex: 1,
    lineHeight: 20,
  },
  // Gerçek dokunma kabı 48dp (hitSlop değil); ikon 20dp ortada.
  badgeClose: {
    minWidth: MIN_TOUCH_TARGET,
    minHeight: MIN_TOUCH_TARGET,
    marginVertical: -9,
    marginRight: -12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
