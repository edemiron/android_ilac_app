import React, { useState, useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { WheelTimePicker } from './WheelTimePicker';
import { Chip } from './Chip';
import { ClinicalButton } from './ClinicalButton';
import { ModalSheet } from './ModalSheet';
import { useLanguage } from '../../contexts/LanguageContext';
import { spacing } from '../../theme/tokens';

export interface WheelTimePickerModalProps {
  visible: boolean;
  initialTime?: string | Date; // 'HH:mm' veya Date
  title?: string;
  onConfirm: (timeString: string, hours: number, minutes: number) => void;
  onCancel: () => void;
}

export const WheelTimePickerModal: React.FC<WheelTimePickerModalProps> = ({
  visible,
  initialTime = '08:00',
  title,
  onConfirm,
  onCancel,
}) => {
  const { language } = useLanguage();
  const isTr = language === 'tr';

  const defaultTimeString =
    initialTime instanceof Date
      ? `${initialTime.getHours().toString().padStart(2, '0')}:${initialTime.getMinutes().toString().padStart(2, '0')}`
      : typeof initialTime === 'string'
        ? initialTime
        : '08:00';

  const [selectedTime, setSelectedTime] = useState<string>(defaultTimeString);
  const [selectedHours, setSelectedHours] = useState<number>(8);
  const [selectedMinutes, setSelectedMinutes] = useState<number>(0);

  useEffect(() => {
    if (visible) {
      const timeStr =
        initialTime instanceof Date
          ? `${initialTime.getHours().toString().padStart(2, '0')}:${initialTime.getMinutes().toString().padStart(2, '0')}`
          : typeof initialTime === 'string'
            ? initialTime
            : '08:00';

      setSelectedTime(timeStr);
      const [h, m] = timeStr.split(':').map(n => parseInt(n, 10));
      setSelectedHours(isNaN(h) ? 8 : h);
      setSelectedMinutes(isNaN(m) ? 0 : m);
    }
  }, [visible, initialTime]);

  const handleTimeChange = (timeStr: string, h: number, m: number) => {
    setSelectedTime(timeStr);
    setSelectedHours(h);
    setSelectedMinutes(m);
  };

  const handleSetExactMinute = (targetMinute: number) => {
    const timeStr = `${selectedHours.toString().padStart(2, '0')}:${targetMinute.toString().padStart(2, '0')}`;
    setSelectedTime(timeStr);
    setSelectedMinutes(targetMinute);
  };

  const handleDone = () => {
    onConfirm(selectedTime, selectedHours, selectedMinutes);
  };

  return (
    <ModalSheet
      visible={visible}
      title={title || (isTr ? 'Saat seçin' : 'Select time')}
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
            title={isTr ? 'Tamam' : 'Done'}
            onPress={handleDone}
            style={styles.button}
          />
        </View>
      }
    >
      {/* Hızlı dakika seçimi: tek seçimli kısa değer çipleri */}
      <View style={styles.quickPillsRow} accessibilityRole="radiogroup">
        {[0, 15, 30, 45].map(min => (
          <Chip
            key={min}
            label={`:${min.toString().padStart(2, '0')}`}
            accessibilityLabel={isTr ? `${min} dakika` : `${min} minutes`}
            selected={selectedMinutes === min}
            onPress={() => handleSetExactMinute(min)}
            role="radio"
          />
        ))}
      </View>

      {/* Tekerlek: saat ve dakika */}
      <WheelTimePicker value={selectedTime} onChange={handleTimeChange} />
    </ModalSheet>
  );
};

const styles = StyleSheet.create({
  quickPillsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  button: {
    flex: 1,
  },
});
