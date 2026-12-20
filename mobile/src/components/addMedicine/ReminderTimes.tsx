import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { formatTimeDisplay } from '../../utils/timeCalculator';
import { TimePickerState } from '../../types/addMedicine.types';
import { ThemeColors } from '../../contexts/ThemeContext';
import { MIN_FONT_SIZE, TARGET_TOUCH_TARGET } from '../../theme/a11y';
import { compositeOver } from '../../theme/contrast';
import { hexAlpha, inkOnTint } from '../../theme/primaryTint';
import { WheelTimePickerModal } from '../common/WheelTimePickerModal';

/**
 * Silme düğmesinin GÖRÜNÜR çapı. Dokunma alanı gerçek kap olarak 48dp'dir
 * (hitSlop ölçümde/erişilebilirlik ağacında sayılmaz, kap boyutu sayılır).
 */
const TIME_CHIP_DELETE_SIZE = 30;

/** Çip ve silme dairesi zemin tonları (selectedColor + hex alfa). */
const CHIP_TINT = '20';
const CHIP_DELETE_TINT = '30';

interface PreviewTime {
  time: string;
}

interface Props {
  previewTimes: PreviewTime[];
  customTimes: string[];
  useCustomTimes: boolean;
  selectedColor: string;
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
  selectedColor,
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
  // Yazı/✕ rengi: ilaç rengi (örn. açık nane #4ECDC4) kendi tonlu zemini üstünde 1,8:1 kalıyordu.
  // Zemin altındaki yüzeylerde (background/card) görünen opak tona göre AA'ya türetilir.
  const surfaces = [colors.background, colors.card];
  const chipInk = inkOnTint(selectedColor, hexAlpha(CHIP_TINT), ...surfaces);
  const deleteInk = inkOnTint(
    selectedColor,
    hexAlpha(CHIP_DELETE_TINT),
    ...surfaces.map(s => compositeOver(selectedColor, hexAlpha(CHIP_TINT), s))
  );
  const displayTimes = useCustomTimes ? customTimes : previewTimes.map(t => t.time);

  return (
    <View style={styles.inputGroup}>
      <View style={styles.timesHeader}>
        <Text style={styles.label}>{label}</Text>
        {!useCustomTimes && (
          <TouchableOpacity onPress={onSwitchToManual}>
            <Text style={styles.editTimesButton}>{language === 'tr' ? 'Duzenle' : 'Edit'}</Text>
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
                { backgroundColor: selectedColor + CHIP_TINT },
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
                <Text style={[styles.timeChipText, { color: chipInk }]}>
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
                  <View
                    style={[
                      styles.timeChipDelete,
                      { backgroundColor: selectedColor + CHIP_DELETE_TINT },
                    ]}
                    importantForAccessibility="no-hide-descendants"
                  >
                    <Text style={[styles.timeChipDeleteText, { color: deleteInk }]}>✕</Text>
                  </View>
                </TouchableOpacity>
              )}
            </View>
          ))}

          {useCustomTimes && (
            <TouchableOpacity style={styles.addTimeChip} onPress={onAddTime}>
              <Text style={styles.addTimeChipText}>+ {language === 'tr' ? 'Ekle' : 'Add'}</Text>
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
              ? 'Saati Düzenle'
              : 'Edit Time'
            : language === 'tr'
              ? 'Saat Ekle'
              : 'Add Time'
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
    editTimesButton: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.primary,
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
      borderRadius: 24,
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
    // Gerçek dokunma hedefi: görsel daire küçük kalır, kap en az 48x48dp.
    timeChipDeleteTarget: {
      minWidth: TARGET_TOUCH_TARGET,
      minHeight: TARGET_TOUCH_TARGET,
      alignItems: 'center',
      justifyContent: 'center',
    },
    timeChipDelete: {
      width: TIME_CHIP_DELETE_SIZE,
      height: TIME_CHIP_DELETE_SIZE,
      borderRadius: TIME_CHIP_DELETE_SIZE / 2,
      backgroundColor: 'rgba(255,255,255,0.3)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    // Renk çağrı yerinde selectedColor ile verilir.
    timeChipDeleteText: {
      fontSize: 14,
      fontWeight: 'bold',
      lineHeight: 16,
    },
    addTimeChip: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      // Gerçek kap >= 48dp (+ Ekle 39dp idi).
      minHeight: TARGET_TOUCH_TARGET,
      justifyContent: 'center',
      borderRadius: 20,
      borderWidth: 2,
      borderStyle: 'dashed',
      borderColor: colors.primary,
    },
    addTimeChipText: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.primary,
    },
    previewNote: {
      fontSize: MIN_FONT_SIZE,
      color: colors.textMuted,
      marginTop: 12,
      fontStyle: 'italic',
    },
    timePickerContainer: {
      backgroundColor: colors.card,
      borderRadius: 12,
      marginTop: 12,
      overflow: 'hidden',
    },
    timePickerHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: colors.divider,
    },
    timePickerTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: colors.text,
    },
    timePickerCancel: {
      fontSize: 16,
      color: colors.error,
    },
    timePickerConfirm: {
      fontSize: 16,
      fontWeight: '600',
      color: colors.primary,
    },
  });
