import React from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { MedicineForm } from '../../types';
import { ThemeColors } from '../../contexts/ThemeContext';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { useLargeFontScale } from '../../hooks/useLargeFontScale';
import { MIN_FONT_SIZE, MIN_TOUCH_TARGET } from '../../theme/a11y';
import { getMenuColors, MENU } from '../../theme/menu';
import { SelectionEye } from '../common/SelectionEye';

interface FormOption {
  value: MedicineForm;
  labelTr: string;
  labelEn: string;
  icon: string; // Ionicons adı (SelectionEye gözün içinde taşır)
}

// Tek ton ikonlar (3x3 ızgara). E-Reçete form rozetleriyle aynı Ionicons kümesi.
const FORM_OPTIONS: FormOption[] = [
  { value: 'tablet', labelTr: 'Tablet', labelEn: 'Tablet', icon: 'tablet-portrait-outline' },
  { value: 'capsule', labelTr: 'Kapsül', labelEn: 'Capsule', icon: 'medical-outline' },
  { value: 'syrup', labelTr: 'Şurup', labelEn: 'Syrup', icon: 'flask-outline' },
  { value: 'drops', labelTr: 'Damla', labelEn: 'Drops', icon: 'water-outline' },
  { value: 'injection', labelTr: 'İğne', labelEn: 'Inject', icon: 'eyedrop-outline' },
  { value: 'cream', labelTr: 'Krem', labelEn: 'Cream', icon: 'hand-left-outline' },
  { value: 'spray', labelTr: 'Sprey', labelEn: 'Spray', icon: 'cloud-outline' },
  { value: 'inhaler', labelTr: 'İnhaler', labelEn: 'Inhaler', icon: 'disc-outline' },
  {
    value: 'other',
    labelTr: 'Diğer',
    labelEn: 'Other',
    icon: 'ellipsis-horizontal-circle-outline',
  },
];

interface Props {
  dosageAmount: string;
  medicineForm: MedicineForm;
  onAmountChange: (amount: string) => void;
  onFormChange: (form: MedicineForm) => void;
  label: string;
  colors: ThemeColors;
  language: 'tr' | 'en';
  legacyDosage?: string;
  onLegacyDosageChange?: (text: string) => void;
}

export function DosageInput({
  dosageAmount,
  medicineForm,
  onAmountChange,
  onFormChange,
  label,
  colors,
  language,
}: Props) {
  const { isTablet } = useResponsiveLayout();
  const largeFont = useLargeFontScale();
  const styles = createStyles(colors);
  const menu = getMenuColors(colors);

  return (
    <View style={styles.inputGroup}>
      <Text style={styles.label}>{label} *</Text>

      <View style={styles.card}>
        {/* Miktar */}
        <Text style={styles.subLabel}>{language === 'tr' ? 'Miktar' : 'Amount'}</Text>
        <TextInput
          style={styles.amountInput}
          value={dosageAmount}
          onChangeText={onAmountChange}
          placeholder="1"
          placeholderTextColor={colors.placeholder}
          keyboardType="numeric"
          maxLength={6}
        />

        {/* Form seçimi */}
        <Text style={[styles.subLabel, { marginTop: 12 }]}>
          {language === 'tr' ? 'Form' : 'Form'}
        </Text>
        <View style={styles.formGrid} accessibilityRole="radiogroup">
          {FORM_OPTIONS.map(opt => {
            const isActive = medicineForm === opt.value;
            const optionLabel = language === 'tr' ? opt.labelTr : opt.labelEn;
            return (
              <TouchableOpacity
                key={opt.value}
                style={[
                  styles.formBtn,
                  isTablet && styles.formBtnTablet,
                  largeFont && styles.formBtnLarge,
                  {
                    borderColor: isActive ? menu.selectedSurface : menu.outline,
                    backgroundColor: isActive ? menu.selectedSurface : menu.groupSurface,
                  },
                ]}
                onPress={() => onFormChange(opt.value)}
                activeOpacity={0.7}
                accessibilityRole="radio"
                accessibilityState={{ checked: isActive }}
                accessibilityLabel={optionLabel}
              >
                <SelectionEye selected={isActive} icon={opt.icon} />
                <Text
                  style={[
                    styles.formBtnText,
                    { color: menu.label },
                    isActive && styles.formBtnTextActive,
                  ]}
                >
                  {optionLabel}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    inputGroup: {
      marginTop: 16,
      zIndex: 1,
    },
    label: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.text,
      marginBottom: 8,
    },
    subLabel: {
      fontSize: MIN_FONT_SIZE,
      fontWeight: '500',
      color: colors.textMuted,
      marginBottom: 6,
    },
    card: {
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 16,
      borderWidth: 1,
      borderColor: colors.border,
    },
    amountInput: {
      backgroundColor: colors.inputBackground || colors.background,
      borderRadius: 10,
      paddingHorizontal: 14,
      paddingVertical: 10,
      fontSize: 22,
      fontWeight: '700',
      color: colors.text,
      borderWidth: 1,
      borderColor: colors.border,
      textAlign: 'center',
    },
    formGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    formBtn: {
      flexBasis: '30%', // 3 sütunlu dengeli ızgara (3x3 = 9 form)
      flexGrow: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingHorizontal: 6,
      paddingVertical: 10,
      borderRadius: MENU.radius.group,
      borderWidth: 1,
      minHeight: MIN_TOUCH_TARGET, // WCAG 2.5.5 / Tremor A11y
    },
    formBtnTablet: {
      flexBasis: '31%',
      flexGrow: 1,
      paddingHorizontal: 12,
    },
    // Büyük yazıda üç sütuna sığmayan etiket yerine iki sütun: metin sarar, kırpılmaz.
    formBtnLarge: {
      flexBasis: '45%',
    },
    formBtnText: {
      flexShrink: 1,
      fontSize: MIN_FONT_SIZE,
      lineHeight: 20,
      fontWeight: '500',
      textAlign: 'center',
    },
    formBtnTextActive: {
      fontWeight: '700',
    },
  });
