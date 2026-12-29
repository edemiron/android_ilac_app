import { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../../contexts/ThemeContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { MIN_FONT_SIZE } from '../../theme/a11y';
import { getMenuColors, MENU } from '../../theme/menu';
import { spacing } from '../../theme/tokens';
import { ClinicalButton } from './ClinicalButton';
import { ModalSheet } from './ModalSheet';
import { OptionRow } from './OptionRow';

export interface SkipReasonOption {
  key: string;
  icon: string;
  labelTr: string;
  labelEn: string;
}

const SKIP_REASONS: SkipReasonOption[] = [
  {
    key: 'side_effect',
    icon: 'warning-outline',
    labelTr: 'Yan etki yaptı / Rahatsız etti',
    labelEn: 'Caused side effects / Discomfort',
  },
  {
    key: 'out_of_stock',
    icon: 'cube-outline',
    labelTr: 'İlacım bitti / Yanımda yok',
    labelEn: 'Out of stock / Not with me',
  },
  {
    key: 'felt_better',
    icon: 'happy-outline',
    labelTr: 'Kendimi iyi hissediyorum',
    labelEn: 'Feeling better / No need',
  },
  {
    key: 'doctor_advised',
    icon: 'medical-outline',
    labelTr: 'Doktor / Eczacı önerisi ile',
    labelEn: 'Doctor / Pharmacist advised',
  },
  {
    key: 'forgot',
    icon: 'time-outline',
    labelTr: 'Zamanı çok geçti / Unuttum',
    labelEn: 'Too late / Forgot',
  },
  {
    key: 'other',
    icon: 'ellipsis-horizontal-circle-outline',
    labelTr: 'Diğer / Açıklama ekle',
    labelEn: 'Other / Custom reason',
  },
];

interface SkipReasonModalProps {
  visible: boolean;
  medicineName?: string;
  onConfirm: (reason: string, customNote?: string) => void;
  onCancel: () => void;
}

export function SkipReasonModal({
  visible,
  medicineName,
  onConfirm,
  onCancel,
}: SkipReasonModalProps) {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  const { language } = useLanguage();
  /** Baştan seçili neden yoktur: hazır gelen seçenek doktor raporuna yanlış neden yazdırıyordu. */
  const [selectedReason, setSelectedReason] = useState<string | null>(null);
  const [customNote, setCustomNote] = useState<string>('');

  const isTr = language === 'tr';

  const reset = () => {
    setSelectedReason(null);
    setCustomNote('');
  };

  const handleConfirm = () => {
    if (!selectedReason) return;
    // Not yalnız "Diğer" seçiliyken görünür; vazgeçilen seçeneğin notu kayda gitmez.
    const note = selectedReason === 'other' ? customNote.trim() : '';
    onConfirm(selectedReason, note || undefined);
    reset();
  };

  const handleCancel = () => {
    reset();
    onCancel();
  };

  return (
    <ModalSheet
      visible={visible}
      title={isTr ? 'İlacı atlama nedeni' : 'Reason for skipping'}
      closeLabel={isTr ? 'Vazgeç' : 'Cancel'}
      onClose={handleCancel}
      scrollable
      actions={
        <View style={styles.buttonRow}>
          <ClinicalButton
            title={isTr ? 'Vazgeç' : 'Cancel'}
            variant="secondary"
            onPress={handleCancel}
            style={styles.button}
          />
          {/* Doz kaydını "atlandı" yapan son onay: dolgulu kırmızı yalnız burada. */}
          <ClinicalButton
            title={isTr ? 'Atla ve kaydet' : 'Skip and save'}
            variant="danger"
            onPress={handleConfirm}
            disabled={!selectedReason}
            style={styles.button}
          />
        </View>
      }
    >
      {medicineName && <Text style={[styles.subtitle, { color: menu.label }]}>{medicineName}</Text>}

      <Text style={[styles.promptText, { color: menu.secondaryText }]}>
        {isTr
          ? 'Doktor raporunuz ve uyum takibiniz için lütfen atlama nedenini belirtin:'
          : 'Please select a reason for your doctor report and adherence record:'}
      </Text>

      <View accessibilityRole="radiogroup">
        {SKIP_REASONS.map(option => (
          <OptionRow
            key={option.key}
            label={isTr ? option.labelTr : option.labelEn}
            selected={selectedReason === option.key}
            onPress={() => setSelectedReason(option.key)}
            leading={<Ionicons name={option.icon} size={MENU.icon.row} color={menu.icon} />}
          />
        ))}
      </View>

      {selectedReason === 'other' && (
        <TextInput
          style={[
            styles.noteInput,
            {
              backgroundColor: colors.inputBackground,
              color: menu.label,
              borderColor: menu.outline,
            },
          ]}
          placeholder={isTr ? 'Açıklamanız (isteğe bağlı)' : 'Explanation (optional)'}
          placeholderTextColor={menu.secondaryText}
          accessibilityLabel={isTr ? 'Açıklama' : 'Explanation'}
          value={customNote}
          onChangeText={setCustomNote}
          maxLength={120}
        />
      )}
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  subtitle: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  promptText: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    marginBottom: spacing.md,
  },
  noteInput: {
    minHeight: MENU.row.touch,
    borderWidth: 1,
    borderRadius: MENU.radius.action,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 16,
    marginTop: spacing.sm,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  button: {
    flex: 1,
  },
});
