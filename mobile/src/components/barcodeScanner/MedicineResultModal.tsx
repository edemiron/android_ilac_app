import React from 'react';
import { View, Text } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { ClinicalButton } from '../common/ClinicalButton';
import { ModalSheet } from '../common/ModalSheet';
import { useLanguage } from '../../contexts/LanguageContext';
import { useTheme } from '../../contexts/ThemeContext';
import { pickOnColor } from '../../theme/contrast';
import { getMenuColors } from '../../theme/menu';
import { getSourceInfo } from '../../services/medicineSearchOrchestrator';
import { modalStyles } from './modalStyles';
import { MedicineResultModalProps } from './types';

function SourceBadge({
  source,
  confidence,
  isTr,
}: {
  source: MedicineResultModalProps['searchSource'];
  confidence: number;
  isTr: boolean;
}) {
  const info = getSourceInfo(source);

  // Rozet dolgusu kaynağa göre değişir; yazı rengi dolgudan kontrastla türetilir.
  const onBadge = pickOnColor(info.color);

  return (
    <View style={[modalStyles.sourceBadge, { backgroundColor: info.color }]}>
      <Text style={[modalStyles.sourceBadgeText, { color: onBadge }]}>{info.name}</Text>
      <Text style={[modalStyles.confidenceText, { color: onBadge }]}>
        {isTr ? `%${confidence} güven` : `${confidence}% confidence`}
      </Text>
    </View>
  );
}

function LowConfidenceWarning({ isTr }: { isTr: boolean }) {
  const { colors } = useTheme();
  return (
    <View
      style={[modalStyles.warningBanner, { backgroundColor: colors.surfaceContainerLow }]}
      accessibilityRole="alert"
    >
      <Ionicons name="alert-circle" size={20} color={colors.warningText} />
      <Text style={[modalStyles.warningBannerText, { color: colors.warningText }]}>
        {isTr
          ? 'Güven skoru düşük. Bilgileri kontrol etmenizi öneririz.'
          : 'Confidence score is low. We recommend checking the details.'}
      </Text>
    </View>
  );
}

interface InfoRowProps {
  label: string;
  value: string | undefined;
  textColor: string;
  secondaryColor: string;
  dividerColor: string;
}

function InfoRow({ label, value, textColor, secondaryColor, dividerColor }: InfoRowProps) {
  return (
    <View style={[modalStyles.infoRow, { borderBottomColor: dividerColor }]}>
      <Text style={[modalStyles.infoLabel, { color: secondaryColor }]}>{label}</Text>
      <Text style={[modalStyles.infoValue, { color: textColor }]}>{value || '-'}</Text>
    </View>
  );
}

export function MedicineResultModal({
  visible,
  foundMedicine,
  scannedBarcode,
  searchSource,
  confidence,
  onConfirm,
  onEdit,
  onRescan,
  onClose,
}: MedicineResultModalProps) {
  const { colors } = useTheme();
  const { language } = useLanguage();
  const isTr = language === 'tr';
  const menu = getMenuColors(colors);
  const sourceInfo = getSourceInfo(searchSource);
  const rowColors = {
    textColor: menu.label,
    secondaryColor: menu.secondaryText,
    dividerColor: menu.hairline,
  };

  return (
    <ModalSheet
      visible={visible}
      title={isTr ? 'İlaç bulundu' : 'Medicine found'}
      onClose={onClose}
      closeLabel={isTr ? 'Kapat' : 'Close'}
      scrollable
      actions={
        <>
          <View style={modalStyles.buttons}>
            <ClinicalButton
              title={isTr ? 'Düzenle' : 'Edit'}
              variant="secondary"
              onPress={onEdit}
              style={modalStyles.button}
            />
            <ClinicalButton
              title={isTr ? 'Onayla' : 'Confirm'}
              onPress={onConfirm}
              style={modalStyles.button}
            />
          </View>
          <ClinicalButton
            title={isTr ? 'Tekrar tara' : 'Scan again'}
            variant="secondary"
            onPress={onRescan}
          />
        </>
      }
    >
      <SourceBadge source={searchSource} confidence={confidence} isTr={isTr} />

      {confidence < 70 && <LowConfidenceWarning isTr={isTr} />}

      <View>
        <InfoRow label={isTr ? 'İlaç adı' : 'Name'} value={foundMedicine?.name} {...rowColors} />

        {foundMedicine?.genericName && (
          <InfoRow
            label={isTr ? 'Etken madde' : 'Active ingredient'}
            value={foundMedicine.genericName}
            {...rowColors}
          />
        )}

        <InfoRow label={isTr ? 'Doz' : 'Dosage'} value={foundMedicine?.dosage} {...rowColors} />

        <InfoRow label="Form" value={foundMedicine?.form} {...rowColors} />

        <InfoRow
          label={isTr ? 'Üretici' : 'Manufacturer'}
          value={foundMedicine?.manufacturer}
          {...rowColors}
        />

        <InfoRow label={isTr ? 'Barkod' : 'Barcode'} value={scannedBarcode} {...rowColors} />
      </View>

      <View style={[modalStyles.sourceInfoBox, { backgroundColor: colors.background }]}>
        <Text style={[modalStyles.sourceInfoText, { color: menu.secondaryText }]}>
          {sourceInfo.description}
        </Text>
      </View>
    </ModalSheet>
  );
}
