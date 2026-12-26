import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { formatTimeDisplay } from '../../utils/timeCalculator';
import { TimePickerState } from '../../types/addMedicine.types';
import { ThemeColors } from '../../contexts/ThemeContext';
import { MIN_FONT_SIZE, TARGET_TOUCH_TARGET } from '../../theme/a11y';
import { getMenuColors, MENU } from '../../theme/menu';
import { WheelTimePickerModal } from '../common/WheelTimePickerModal';

interface PreviewTime {
  time: string;
}

interface Props {
  previewTimes: PreviewTime[];
  customTimes: string[];
  useCustomTimes: boolean;
  wakeUpTime: string;
  sleepTime: string;
  timePickerState: TimePickerState;
  onEditTime: (index: number, time: string) => void;
  onDeleteTime: (index: number) => void;
  onAddTime: () => void;
  onTimeChange: (event: DateTimePickerEvent, date?: Date) => void;
  onConfirmTime: () => void;
  onCloseTimePicker: () => void;
  onSwitchToManual: () => void;
  label: string;
  colors: ThemeColors;
  language: 'tr' | 'en';
}

export function ReminderTimes({
  previewTimes,
  customTimes,
  useCustomTimes,
  wakeUpTime,
  sleepTime,
  timePickerState,
  onEditTime,
  onDeleteTime,
  onAddTime,
  onTimeChange,
  onConfirmTime,
  onCloseTimePicker,
  onSwitchToManual,
  label,
  colors,
  language,
}: Props) {
  const styles = createStyles(colors);
  const menu = getMenuColors(colors);
  const displayTimes = useCustomTimes ? customTimes : previewTimes.map(t => t.time);

  return (
    <View style={styles.inputGroup}>
      <View style={styles.timesHeader}>
        <Text style={styles.label}>{label}</Text>
        {!useCustomTimes && (
          <TouchableOpacity
            style={styles.editTimesTarget}
            onPress={onSwitchToManual}
            accessibilityRole="button"
            accessibilityLabel={language === 'tr' ? 'Saatleri düzenle' : 'Edit times'}
          >
            <Text style={styles.editTimesButton}>{language === 'tr' ? 'Düzenle' : 'Edit'}</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.previewContainer}>
        {!useCustomTimes && (
          <Text style={styles.previewInfo}>
            {language === 'tr' ? 'Uyanma' : 'Wake'}: {wakeUpTime} |{' '}
            {language === 'tr' ? 'Uyku' : 'Sleep'}: {sleepTime}
          </Text>
        )}

        <View style={styles.timesPreview}>
          {displayTimes.map((time, index) => (
            // Çip artık View: düzenle ve sil AYRI kardeş dokunmatikler. Eskiden silme
            // düğmesi düzenleme düğmesinin İÇİNDEYDİ (iç içe odak hedefi, 18dp, etiketsiz).
            <View
              key={index}
              style={[
                styles.timeChip,
                !useCustomTimes && styles.timeChipStatic,
                { backgroundColor: menu.tray },
              ]}
            >
              <TouchableOpacity
                style={styles.timeChipMain}
                onPress={() => useCustomTimes && onEditTime(index, time)}
                onLongPress={() => useCustomTimes && onDeleteTime(index)}
                // Otomatik saatlerde çip düzenlenemez: "düğme" diye okunmasın.
                disabled={!useCustomTimes}
                accessibilityRole={useCustomTimes ? 'button' : undefined}
                accessibilityLabel={
                  useCustomTimes
                    ? `${language === 'tr' ? 'Saati düzenle' : 'Edit time'} ${formatTimeDisplay(time)}`
                    : formatTimeDisplay(time)
                }
              >
                <Text style={[styles.timeChipText, { color: menu.label }]}>
                  {formatTimeDisplay(time)}
                </Text>
              </TouchableOpacity>
              {useCustomTimes && (
                <TouchableOpacity
                  style={styles.timeChipDeleteTarget}
                  onPress={() => onDeleteTime(index)}
                  accessibilityRole="button"
                  accessibilityLabel={`${language === 'tr' ? 'Saati sil' : 'Delete time'} ${formatTimeDisplay(time)}`}
                >
                  <Ionicons name="close" size={20} color={menu.icon} />
                </TouchableOpacity>
              )}
            </View>
          ))}

          {useCustomTimes && (
            <TouchableOpacity
              style={[styles.addTimeChip, { borderColor: menu.outline }]}
              onPress={onAddTime}
              accessibilityRole="button"
              accessibilityLabel={language === 'tr' ? 'Saat ekle' : 'Add time'}
            >
              <Ionicons name="add" size={MENU.icon.header} color={menu.icon} />
              <Text style={[styles.addTimeChipText, { color: menu.label }]}>
                {language === 'tr' ? 'Ekle' : 'Add'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <WheelTimePickerModal
        visible={timePickerState.showTimePicker}
        initialTime={timePickerState.tempTime}
        title={
          timePickerState.editingTimeIndex !== null
            ? language === 'tr'
              ? 'Saati düzenle'
              : 'Edit time'
            : language === 'tr'
              ? 'Saat ekle'
              : 'Add time'
        }
        onConfirm={(timeStr, h, m) => {
          const date = new Date();
          date.setHours(h, m, 0, 0);
          onTimeChange(
            {
              type: 'set',
              nativeEvent: { timestamp: date.getTime() },
            } as unknown as DateTimePickerEvent,
            date
          );
          // Android'de `onTimeChange` secilen saati ZATEN kaydedip pencereyi
          // kapatir. Ardindan `onConfirmTime` cagirmak, henuz guncellenmemis
          // (bayat) `tempTime` ile ikinci kez kaydediyordu: duzenlemede ESKI
          // saat geri yaziliyor, eklemede listeye fazladan "su anki saat"
          // giriyordu. (Cihazda dogrulandi, 2026-11-12.)
          if (Platform.OS !== 'android') {
            onConfirmTime();
          }
        }}
        onCancel={onCloseTimePicker}
      />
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
    },
    timesHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8,
    },
    // Metin bağlantısı da 48dp'lik gerçek kap taşır.
    editTimesTarget: {
      minWidth: TARGET_TOUCH_TARGET,
      minHeight: TARGET_TOUCH_TARGET,
      alignItems: 'center',
      justifyContent: 'center',
    },
    editTimesButton: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.primaryText,
    },
    previewContainer: {
      borderRadius: 12,
      paddingTop: 8,
    },
    previewInfo: {
      fontSize: MIN_FONT_SIZE,
      color: colors.textMuted,
      marginBottom: 12,
    },
    timesPreview: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    timeChip: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingRight: 2,
      borderRadius: MENU.radius.action,
      minHeight: TARGET_TOUCH_TARGET,
    },
    // Otomatik saatlerde sil düğmesi yok: sağ boşluk soldakiyle simetrik olsun.
    timeChipStatic: {
      paddingRight: 14,
    },
    // Sol iç boşluk düzenle hedefinin İÇİNDE: "08:00" (~35dp) + 14 >= 48dp genişlik.
    timeChipMain: {
      justifyContent: 'center',
      paddingLeft: 14,
      minWidth: TARGET_TOUCH_TARGET,
      minHeight: TARGET_TOUCH_TARGET,
    },
    timeChipText: {
      fontSize: 14,
      fontWeight: '600',
    },
    timeChipDeleteTarget: {
      minWidth: TARGET_TOUCH_TARGET,
      minHeight: TARGET_TOUCH_TARGET,
      alignItems: 'center',
      justifyContent: 'center',
    },
    // Ekle kutusu eylemdir: köşeli (12dp), kesikli çerçeve; çerçeve rengi çağrı yerinde verilir.
    addTimeChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 14,
      paddingVertical: 8,
      // Gerçek kap >= 48dp (+ Ekle 39dp idi).
      minHeight: TARGET_TOUCH_TARGET,
      borderRadius: MENU.radius.action,
      borderWidth: 2,
      borderStyle: 'dashed',
    },
    addTimeChipText: {
      fontSize: 14,
      fontWeight: '600',
    },
  });
