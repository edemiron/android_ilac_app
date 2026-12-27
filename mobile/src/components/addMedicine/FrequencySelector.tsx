import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { FREQUENCY_OPTIONS, MAX_FREQUENCY, MIN_FREQUENCY } from '../../types/addMedicine.types';
import { ThemeColors } from '../../contexts/ThemeContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { MIN_FONT_SIZE } from '../../theme/a11y';
import { getMenuColors } from '../../theme/menu';
import { Chip } from '../common/Chip';
import { ClinicalButton } from '../common/ClinicalButton';
import { ModalSheet } from '../common/ModalSheet';

interface Props {
  value: number;
  onSelect: (frequency: number) => void;
  /** Otomatik saat önerisi - sıklık seçilince tetiklenir */
  onAutoTimes?: (times: string[]) => void;
  label: string;
  colors: ThemeColors;
}

export function FrequencySelector({ value, onSelect, onAutoTimes, label, colors }: Props) {
  const { t } = useLanguage();
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customValue, setCustomValue] = useState('');
  const [customError, setCustomError] = useState('');

  const styles = createStyles(colors);
  const menu = getMenuColors(colors);

  // 08:00 - 21:00 arasına frekansa göre eşit aralıklı saatler üret
  const getAutoTimes = (count: number): string[] => {
    if (count <= 0) return [];
    const startMinutes = 8 * 60; // 08:00
    const endMinutes = 21 * 60; // 21:00
    const step = count === 1 ? 0 : (endMinutes - startMinutes) / (count - 1);
    return Array.from({ length: count }, (_, i) => {
      const totalMins = Math.round(startMinutes + step * i);
      const h = Math.floor(totalMins / 60)
        .toString()
        .padStart(2, '0');
      const m = (totalMins % 60).toString().padStart(2, '0');
      return `${h}:${m}`;
    });
  };

  const isCustomValue = value > 6;

  const handleCustomPress = () => {
    setCustomValue(isCustomValue ? String(value) : '7');
    setCustomError('');
    setShowCustomModal(true);
  };

  const handleCustomConfirm = () => {
    const numValue = parseInt(customValue, 10);

    if (isNaN(numValue) || numValue < MIN_FREQUENCY || numValue > MAX_FREQUENCY) {
      setCustomError(t('frequency_range_error'));
      return;
    }

    onSelect(numValue);
    if (onAutoTimes) onAutoTimes(getAutoTimes(numValue));
    setShowCustomModal(false);
    setCustomValue('');
    setCustomError('');
  };

  const handleCustomCancel = () => {
    setShowCustomModal(false);
    setCustomValue('');
    setCustomError('');
  };

  const handleCustomValueChange = (text: string) => {
    // Sadece rakam kabul et
    const numericText = text.replace(/[^0-9]/g, '');
    setCustomValue(numericText);
    setCustomError('');
  };

  return (
    <View style={styles.inputGroup}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.frequencyContainer} accessibilityRole="radiogroup">
        {FREQUENCY_OPTIONS.map(f => (
          <Chip
            key={f}
            label={`${f}x`}
            selected={value === f}
            role="radio"
            onPress={() => {
              onSelect(f);
              if (onAutoTimes) onAutoTimes(getAutoTimes(f));
            }}
            testID={`frequency-button-${f}`}
          />
        ))}
        <Chip
          label={isCustomValue ? `${value}x` : t('custom')}
          selected={isCustomValue}
          role="radio"
          onPress={handleCustomPress}
          testID="frequency-button-custom"
        />
      </View>

      <ModalSheet
        visible={showCustomModal}
        title={t('custom_frequency_title')}
        closeLabel={t('cancel')}
        onClose={handleCustomCancel}
        scrollable
        actions={
          <View style={styles.modalButtons}>
            <ClinicalButton
              title={t('cancel')}
              variant="secondary"
              onPress={handleCustomCancel}
              style={styles.modalButton}
              testID="custom-frequency-cancel"
            />
            <ClinicalButton
              title={t('ok')}
              onPress={handleCustomConfirm}
              style={styles.modalButton}
              testID="custom-frequency-confirm"
            />
          </View>
        }
      >
        <TextInput
          style={[styles.modalInput, customError ? styles.modalInputError : null]}
          value={customValue}
          onChangeText={handleCustomValueChange}
          keyboardType="number-pad"
          placeholder={t('custom_frequency_placeholder')}
          placeholderTextColor={menu.secondaryText}
          accessibilityLabel={t('custom_frequency_title')}
          maxLength={2}
          autoFocus
          testID="custom-frequency-input"
        />

        {customError ? (
          <Text style={styles.errorText} testID="custom-frequency-error">
            {customError}
          </Text>
        ) : (
          <Text style={styles.hintText}>
            {MIN_FREQUENCY}-{MAX_FREQUENCY}
          </Text>
        )}
      </ModalSheet>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    inputGroup: {
      marginTop: 20,
      zIndex: 1,
    },
    label: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.text,
      marginBottom: 8,
    },
    frequencyContainer: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    modalInput: {
      width: '100%',
      backgroundColor: colors.inputBackground,
      borderRadius: 12,
      paddingVertical: 14,
      paddingHorizontal: 16,
      fontSize: 24,
      fontWeight: '600',
      color: colors.text,
      textAlign: 'center',
      borderWidth: 1,
      borderColor: colors.inputBorder,
    },
    modalInputError: {
      borderColor: colors.error,
    },
    hintText: {
      fontSize: MIN_FONT_SIZE,
      color: colors.textSecondary,
      marginTop: 8,
      textAlign: 'center',
    },
    errorText: {
      fontSize: MIN_FONT_SIZE,
      color: colors.error,
      marginTop: 8,
      textAlign: 'center',
    },
    modalButtons: {
      flexDirection: 'row',
      gap: 12,
    },
    modalButton: {
      flex: 1,
    },
  });
