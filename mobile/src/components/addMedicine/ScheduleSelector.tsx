import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { ScheduleType } from '../../types';
import { ThemeColors } from '../../contexts/ThemeContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { getCourseEndDateKey } from '../../utils/timeCalculator';
import { endDateToLocalDateKey } from '../../domain/doseLog';
import { MIN_FONT_SIZE } from '../../theme/a11y';
import { getMenuColors } from '../../theme/menu';
import { Chip } from '../common/Chip';

interface ScheduleSelectorProps {
  scheduleType: ScheduleType;
  specificDays: number[];
  intervalDays: number;
  cycleDaysOn: number;
  cycleDaysOff: number;
  endDate: string | null;
  onScheduleTypeChange: (type: ScheduleType) => void;
  onSpecificDaysChange: (days: number[]) => void;
  onIntervalDaysChange: (interval: number) => void;
  onCycleChange: (daysOn: number, daysOff: number) => void;
  onEndDateChange: (endDate: string | null) => void;
  colors: ThemeColors;
}

const DAYS_OF_WEEK = [
  { day: 1, labelTr: 'Pzt', labelEn: 'Mon' },
  { day: 2, labelTr: 'Sal', labelEn: 'Tue' },
  { day: 3, labelTr: 'Çar', labelEn: 'Wed' },
  { day: 4, labelTr: 'Per', labelEn: 'Thu' },
  { day: 5, labelTr: 'Cum', labelEn: 'Fri' },
  { day: 6, labelTr: 'Cmt', labelEn: 'Sat' },
  { day: 0, labelTr: 'Paz', labelEn: 'Sun' },
];

const INTERVAL_PRESETS = [2, 3, 4, 5, 7];

export function ScheduleSelector({
  scheduleType = 'daily',
  specificDays = [1, 2, 3, 4, 5],
  intervalDays = 2,
  cycleDaysOn = 21,
  cycleDaysOff = 7,
  endDate = null,
  onScheduleTypeChange,
  onSpecificDaysChange,
  onIntervalDaysChange,
  onCycleChange,
  onEndDateChange,
  colors,
}: ScheduleSelectorProps) {
  const { language } = useLanguage();
  const isTr = language === 'tr';
  const menu = getMenuColors(colors);

  const toggleDay = (day: number) => {
    if (specificDays.includes(day)) {
      if (specificDays.length === 1) return; // En az 1 gün seçili kalmalı
      onSpecificDaysChange(specificDays.filter(d => d !== day));
    } else {
      onSpecificDaysChange([...specificDays, day]);
    }
  };

  const scheduleTypes: { type: ScheduleType; label: string }[] = [
    { type: 'daily', label: isTr ? 'Her gün' : 'Daily' },
    { type: 'specific_days', label: isTr ? 'Belirli günler' : 'Specific days' },
    { type: 'interval_days', label: isTr ? 'Aralıklı' : 'Interval' },
    { type: 'cycle', label: isTr ? 'Döngü (kür)' : 'Cycle' },
  ];

  const cyclePresets: { on: number; off: number; label: string }[] = [
    { on: 21, off: 7, label: isTr ? '21 gün al + 7 gün ara' : '21 days on, 7 days off' },
    { on: 28, off: 0, label: isTr ? '28 gün kesintisiz' : '28 days, no break' },
    { on: 5, off: 2, label: isTr ? '5 gün al + 2 gün ara' : '5 days on, 2 days off' },
  ];

  const endDateOptions: { days: number | null; label: string }[] = [
    { days: null, label: isTr ? 'Süresiz' : 'Ongoing' },
    { days: 5, label: isTr ? '5 gün' : '5 days' },
    { days: 7, label: isTr ? '7 gün (antibiyotik)' : '7 days' },
    { days: 14, label: isTr ? '14 gün' : '14 days' },
    { days: 30, label: isTr ? '1 ay' : '1 month' },
  ];

  // endDate hem yeni yerel gün anahtarı hem eski ISO damgası olabilir; karşılaştırma yerel güne
  // göre yapılır (slice(0, 10) UTC gününe kayardı).
  const endKey = endDateToLocalDateKey(endDate);
  const isEndDateOptionSelected = (days: number | null) =>
    days === null ? endDate === null : endKey === getCourseEndDateKey(days);

  // Çipler bugüne göre hesaplanır: hiçbiri eşleşmiyorsa (özel/eski tarih, ya da ertesi gün
  // açılan düzenleme ekranı) kullanıcı bir bitiş tarihi olduğunu görebilsin.
  let endDateCaption: string | null = null;
  if (endDate !== null && endKey && !endDateOptions.some(o => isEndDateOptionSelected(o.days))) {
    const [yyyy, mm, dd] = endKey.split('-');
    endDateCaption = isTr ? `Bitiş: ${dd}.${mm}.${yyyy}` : `Ends: ${yyyy}-${mm}-${dd}`;
  }

  return (
    <View style={styles.container}>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>
        {isTr ? 'Kullanım takvimi ve sıklığı' : 'Schedule and frequency'}
      </Text>

      {/* Takvim türü: tek seçim */}
      <View style={styles.chipRow} accessibilityRole="radiogroup">
        {scheduleTypes.map(item => (
          <Chip
            key={item.type}
            label={item.label}
            selected={scheduleType === item.type}
            role="radio"
            onPress={() => onScheduleTypeChange(item.type)}
          />
        ))}
      </View>

      {/* Dynamic Sub-Options */}
      {scheduleType === 'specific_days' && (
        <View style={styles.subOptionContainer}>
          <Text style={[styles.subOptionTitle, { color: menu.secondaryText }]}>
            {isTr ? 'İlacın alınacağı günleri seçin' : 'Select days to take'}
          </Text>
          <View style={styles.chipRow}>
            {DAYS_OF_WEEK.map(d => (
              <Chip
                key={d.day}
                label={isTr ? d.labelTr : d.labelEn}
                selected={specificDays.includes(d.day)}
                role="checkbox"
                labelInEye
                onPress={() => toggleDay(d.day)}
              />
            ))}
          </View>
        </View>
      )}

      {scheduleType === 'interval_days' && (
        <View style={styles.subOptionContainer}>
          <Text style={[styles.subOptionTitle, { color: menu.secondaryText }]}>
            {isTr ? 'Kaç günde bir alınacak?' : 'Interval in days'}
          </Text>
          <View style={styles.chipRow} accessibilityRole="radiogroup">
            {INTERVAL_PRESETS.map(preset => (
              <Chip
                key={preset}
                label={isTr ? `${preset} günde 1` : `Every ${preset} days`}
                selected={intervalDays === preset}
                role="radio"
                onPress={() => onIntervalDaysChange(preset)}
              />
            ))}
          </View>
        </View>
      )}

      {scheduleType === 'cycle' && (
        <View style={styles.subOptionContainer}>
          <Text style={[styles.subOptionTitle, { color: menu.secondaryText }]}>
            {isTr ? 'Döngü modeli (örn. doğum kontrol)' : 'Cycle model (e.g. birth control)'}
          </Text>
          <View style={styles.chipRow} accessibilityRole="radiogroup">
            {cyclePresets.map(c => (
              <Chip
                key={`${c.on}_${c.off}`}
                label={c.label}
                selected={cycleDaysOn === c.on && cycleDaysOff === c.off}
                role="radio"
                onPress={() => onCycleChange(c.on, c.off)}
              />
            ))}
          </View>
        </View>
      )}

      {/* Tedavi Bitiş Tarihi (Kür / Antibiyotik Süresi) */}
      <View style={[styles.endDateContainer, { borderTopColor: menu.hairline }]}>
        <View style={styles.endDateHeader}>
          <Ionicons name="flag-outline" size={18} color={menu.icon} />
          <Text style={[styles.endDateTitle, { color: colors.text }]}>
            {isTr ? 'Tedavi bitiş tarihi (kür)' : 'Treatment end date (course)'}
          </Text>
        </View>
        <View style={styles.chipRow} accessibilityRole="radiogroup">
          {endDateOptions.map(opt => (
            <Chip
              key={opt.label}
              label={opt.label}
              selected={isEndDateOptionSelected(opt.days)}
              role="radio"
              onPress={() => {
                if (opt.days === null) {
                  onEndDateChange(null);
                } else {
                  // Bitiş günü kapsayıcı: "7 gün" bugün dahil 7 doz günü (yerel gün anahtarı).
                  onEndDateChange(getCourseEndDateKey(opt.days));
                }
              }}
            />
          ))}
        </View>
        {endDateCaption ? (
          <Text
            style={[styles.endDateCaption, { color: menu.secondaryText }]}
            accessibilityLabel={endDateCaption}
          >
            {endDateCaption}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 16,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 10,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  subOptionContainer: {
    marginTop: 12,
    marginBottom: 10,
  },
  subOptionTitle: {
    fontSize: MIN_FONT_SIZE,
    marginBottom: 8,
  },
  endDateContainer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  endDateHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  endDateTitle: {
    flexShrink: 1,
    fontSize: MIN_FONT_SIZE,
    fontWeight: '600',
  },
  endDateCaption: {
    fontSize: MIN_FONT_SIZE,
    marginTop: 8,
  },
});
