import React from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { MedicineForm } from '../../types';
import { ThemeColors } from '../../contexts/ThemeContext';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { MIN_FONT_SIZE } from '../../theme/a11y';
import { ensureContrast } from '../../theme/contrast';
import { hexAlpha, inkOnTint } from '../../theme/primaryTint';

interface FormOption {
  value: MedicineForm;
  labelTr: string;
  labelEn: string;
  icon: string; // MaterialCommunityIcons name
  color: string;
}

// MaterialCommunityIcons tıbbi ikonları — tüm Android sürümlerinde çalışır (3x3 Izgara)
const FORM_OPTIONS: FormOption[] = [
  { value: 'tablet', labelTr: 'Tablet', labelEn: 'Tablet', icon: 'pill', color: '#3B82F6' },
  {
    value: 'capsule',
    labelTr: 'Kapsül',
    labelEn: 'Capsule',
    icon: 'pill-multiple',
    color: '#8B5CF6',
  },
  {
    value: 'syrup',
    labelTr: 'Şurup',
    labelEn: 'Syrup',
    icon: 'bottle-tonic-outline',
    color: '#06B6D4',
  },
  { value: 'drops', labelTr: 'Damla', labelEn: 'Drops', icon: 'water-outline', color: '#10B981' },
  { value: 'injection', labelTr: 'İğne', labelEn: 'Inject', icon: 'needle', color: '#F43F5E' },
  {
    value: 'cream',
    labelTr: 'Krem',
    labelEn: 'Cream',
    icon: 'hand-back-right-outline',
    color: '#EC4899',
  },
  { value: 'spray', labelTr: 'Sprey', labelEn: 'Spray', icon: 'spray', color: '#14B8A6' },
  { value: 'inhaler', labelTr: 'İnhaler', labelEn: 'Inhaler', icon: 'lungs', color: '#6366F1' },
  { value: 'other', labelTr: 'Diğer', labelEn: 'Other', icon: 'medical-bag', color: '#F59E0B' },
];

/** Seçili form düğmesi zemin tonu (opt.color + hex alfa). */
const ACTIVE_TINT = '18';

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
  const styles = createStyles(colors);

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
        <View style={styles.formGrid}>
          {FORM_OPTIONS.map(opt => {
            const isActive = medicineForm === opt.value;
            // Sabit form renkleri (mavi #3B82F6 3,3:1, mor/turkuaz/amber 1,4-2,5:1) kart zemininde AA'yı
            // geçmiyordu: seçili metin/ikon tonlu zemine, pasif ikon karta göre türetilir (ton korunur).
            const activeInk = inkOnTint(opt.color, hexAlpha(ACTIVE_TINT), colors.card);
            const idleIcon = ensureContrast(opt.color, colors.card);
            return (
              <TouchableOpacity
                key={opt.value}
                style={[
                  styles.formBtn,
                  isTablet && styles.formBtnTablet,
                  {
                    borderColor: isActive ? opt.color : colors.border,
                    backgroundColor: isActive ? opt.color + ACTIVE_TINT : 'transparent',
                  },
                ]}
                onPress={() => onFormChange(opt.value)}
                activeOpacity={0.7}
                hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                accessibilityRole="button"
                accessibilityState={{ selected: isActive }}
              >
                <MaterialCommunityIcons
                  name={opt.icon}
                  size={20}
                  color={isActive ? activeInk : idleIcon}
                />
                <Text
                  numberOfLines={1}
                  style={[
                    styles.formBtnText,
                    { color: isActive ? activeInk : colors.textMuted },
                    isActive && { fontWeight: '700' },
                  ]}
                >
                  {language === 'tr' ? opt.labelTr : opt.labelEn}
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
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 5,
      paddingHorizontal: 6,
      paddingVertical: 10,
      borderRadius: 12,
      borderWidth: 1.5,
      minHeight: 48, // WCAG 2.5.5 / Tremor A11y
    },
    formBtnTablet: {
      flexBasis: '31%',
      flexGrow: 1,
      paddingHorizontal: 12,
    },
    formBtnText: {
      flexShrink: 1,
      fontSize: MIN_FONT_SIZE,
      fontWeight: '600',
    },
  });
