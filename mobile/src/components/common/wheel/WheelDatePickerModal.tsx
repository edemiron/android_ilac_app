import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../../contexts/ThemeContext';
import { useLanguage } from '../../../contexts/LanguageContext';
import { isoToParts } from '../../../domain/dateParts';
import { ageFromParts, type WheelColumnId } from '../../../domain/wheelDateModel';
import { getMenuColors, MENU } from '../../../theme/menu';
import { spacing } from '../../../theme/tokens';
import { ClinicalButton } from '../ClinicalButton';
import { ModalSheet } from '../ModalSheet';
import { WHEEL_CONTAINER_HEIGHT } from './constants';
import { WheelDatePicker } from './WheelDatePicker';

export interface WheelDatePickerModalProps {
  readonly visible: boolean;
  readonly value: string; // 'yyyy-MM-dd'
  readonly range?: { readonly min: string; readonly max: string };
  readonly title?: string;
  readonly onConfirm: (iso: string) => void;
  readonly onCancel: () => void;
  readonly columnOrder?: readonly WheelColumnId[];
  readonly soundEnabled?: boolean;
}

export const WheelDatePickerModal = React.memo(function WheelDatePickerModal({
  visible,
  value,
  range,
  title,
  onConfirm,
  onCancel,
  columnOrder,
  soundEnabled = true,
}: WheelDatePickerModalProps) {
  const { colors, isDark } = useTheme();
  const { language } = useLanguage();
  const isTr = language === 'tr';
  const menu = getMenuColors(colors);

  const [draftIso, setDraftIso] = useState<string>(value);

  useEffect(() => {
    if (visible) {
      setDraftIso(value || '');
    }
  }, [visible, value]);

  const handlePickerChange = useCallback((iso: string) => {
    setDraftIso(iso);
  }, []);

  const handleConfirm = useCallback(() => {
    onConfirm(draftIso);
  }, [onConfirm, draftIso]);

  const modalTitle = title ?? (isTr ? 'Doğum tarihi seçin' : 'Select birth date');

  // Taslak tarihe göre anlık yaş
  const today = new Date();
  const currentAge = draftIso
    ? ageFromParts(isoToParts(draftIso) ?? { year: 2000, month: 1, day: 1 }, {
        year: today.getFullYear(),
        month: today.getMonth() + 1,
        day: today.getDate(),
      })
    : null;

  return (
    <ModalSheet
      visible={visible}
      title={modalTitle}
      closeLabel={isTr ? 'Kapat' : 'Close'}
      onClose={onCancel}
      actions={
        <View style={styles.actions}>
          <ClinicalButton
            title={isTr ? 'Vazgeç' : 'Cancel'}
            onPress={onCancel}
            variant="secondary"
            style={styles.button}
          />
          <ClinicalButton
            title={isTr ? 'Tamam' : 'OK'}
            onPress={handleConfirm}
            style={styles.button}
          />
        </View>
      }
    >
      {/* Yaş: taslak tarihe göre anlık */}
      {currentAge !== null && (
        <View style={[styles.ageBadge, { backgroundColor: menu.tray }]}>
          <Text style={[styles.ageBadgeText, { color: menu.label }]}>
            {isTr ? `${currentAge} yaşında` : `${currentAge} years old`}
          </Text>
        </View>
      )}

      {/* 3 sütunlu çark gövdesi */}
      <View style={styles.pickerWrapper}>
        <WheelDatePicker
          value={draftIso}
          range={range}
          onChange={handlePickerChange}
          colors={colors}
          isDark={isDark}
          isTr={isTr}
          columnOrder={columnOrder}
          soundEnabled={soundEnabled}
        />
      </View>
    </ModalSheet>
  );
});

const styles = StyleSheet.create({
  ageBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: MENU.radius.round,
    marginBottom: spacing.xs,
  },
  ageBadgeText: {
    fontSize: 14,
    fontWeight: '700',
  },
  pickerWrapper: {
    height: WHEEL_CONTAINER_HEIGHT,
    marginVertical: 4,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  button: {
    flex: 1,
  },
});
