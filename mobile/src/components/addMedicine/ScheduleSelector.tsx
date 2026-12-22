import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { ScheduleType } from '../../types';
import { ThemeColors } from '../../contexts/ThemeContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { getCourseEndDateKey } from '../../utils/timeCalculator';
import { endDateToLocalDateKey } from '../../domain/doseLog';
import { MIN_FONT_SIZE, MIN_TOUCH_TARGET } from '../../theme/a11y';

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

  const toggleDay = (day: number) => {
    if (specificDays.includes(day)) {
      if (specificDays.length === 1) return; // En az 1 gün seçili kalmalı
      onSpecificDaysChange(specificDays.filter(d => d !== day));
    } else {
      onSpecificDaysChange([...specificDays, day]);
    }
  };

  const scheduleTypes: { type: ScheduleType; icon: string; label: string }[] = [
    { type: 'daily', icon: 'calendar', label: isTr ? 'Her Gün' : 'Daily' },
    { type: 'specific_days', icon: 'today', label: isTr ? 'Belirli Günler' : 'Specific Days' },
    { type: 'interval_days', icon: 'hourglass', label: isTr ? 'Aralıklı' : 'Interval' },
    { type: 'cycle', icon: 'repeat', label: isTr ? 'Döngü (Kür)' : 'Cycle' },
  ];

  const endDateOptions: { days: number | null; label: string }[] = [
    { days: null, label: isTr ? 'Süresiz' : 'Ongoing' },
    { days: 5, label: isTr ? '5 Gün' : '5 Days' },
    { days: 7, label: isTr ? '7 Gün (Antibiyotik)' : '7 Days' },
    { days: 14, label: isTr ? '14 Gün' : '14 Days' },
    { days: 30, label: isTr ? '1 Ay' : '1 Month' },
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
        {isTr ? 'Kullanım Takvimi ve Sıklığı' : 'Schedule & Frequency'}
      </Text>

      {/* Schedule Type Segment Selector */}
      <View style={[styles.typeGrid, { backgroundColor: colors.inputBackground }]}>
        {scheduleTypes.map(item => {
          const isSelected = scheduleType === item.type;
          return (
            <TouchableOpacity
              key={item.type}
              activeOpacity={0.7}
              onPress={() => onScheduleTypeChange(item.type)}
              style={[
                styles.typeButton,
                isSelected && [styles.typeButtonActive, { backgroundColor: colors.card }],
              ]}
            >
              <Ionicons
                name={item.icon}
                size={16}
                color={isSelected ? colors.primary : colors.textSecondary}
              />
              <Text
                style={[
                  styles.typeLabel,
                  {
                    color: isSelected ? colors.primary : colors.textSecondary,
                    fontWeight: isSelected ? '700' : '400',
                  },
                ]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Dynamic Sub-Options */}
      {scheduleType === 'specific_days' && (
        <View style={styles.subOptionContainer}>
          <Text style={[styles.subOptionTitle, { color: colors.textSecondary }]}>
            {isTr ? 'İlacın Alınacağı Günleri Seçin:' : 'Select Days to Take:'}
          </Text>
          <View style={styles.daysRow}>
            {DAYS_OF_WEEK.map(d => {
              const isSelected = specificDays.includes(d.day);
              return (
                <TouchableOpacity
                  key={d.day}
                  activeOpacity={0.7}
                  onPress={() => toggleDay(d.day)}
                  style={[
                    styles.dayChip,
                    {
                      backgroundColor: isSelected ? colors.primary : colors.inputBackground,
                      borderColor: isSelected ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.dayText,
                      { color: isSelected ? colors.textOnPrimary : colors.text },
                    ]}
                  >
                    {isTr ? d.labelTr : d.labelEn}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      {scheduleType === 'interval_days' && (
        <View style={styles.subOptionContainer}>
          <Text style={[styles.subOptionTitle, { color: colors.textSecondary }]}>
            {isTr ? 'Kaç günde bir alınacak?' : 'Interval in Days:'}
          </Text>
          <View style={styles.presetRow}>
            {INTERVAL_PRESETS.map(preset => {
              const isSelected = intervalDays === preset;
              return (
                <TouchableOpacity
                  key={preset}
                  activeOpacity={0.7}
                  onPress={() => onIntervalDaysChange(preset)}
                  style={[
                    styles.presetChip,
                    {
                      backgroundColor: isSelected ? colors.primary : colors.inputBackground,
                      borderColor: isSelected ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.presetText,
                      { color: isSelected ? colors.textOnPrimary : colors.text },
                    ]}
                  >
                    {isTr ? `${preset} Günde 1` : `Every ${preset}d`}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      {scheduleType === 'cycle' && (
        <View style={styles.subOptionContainer}>
          <Text style={[styles.subOptionTitle, { color: colors.textSecondary }]}>
            {isTr ? 'Döngü Modeli (Örn: Doğum Kontrol):' : 'Cycle Model (e.g. Birth Control):'}
          </Text>
          <View style={styles.presetRow}>
            {[
              { on: 21, off: 7, label: '21 gün al + 7 gün ara' },
              { on: 28, off: 0, label: '28 gün kesintisiz' },
              { on: 5, off: 2, label: '5 gün al + 2 gün ara' },
            ].map(c => {
              const isSelected = cycleDaysOn === c.on && cycleDaysOff === c.off;
              return (
                <TouchableOpacity
                  key={`${c.on}_${c.off}`}
                  activeOpacity={0.7}
                  onPress={() => onCycleChange(c.on, c.off)}
                  style={[
                    styles.cycleChip,
                    {
                      backgroundColor: isSelected ? colors.primary : colors.inputBackground,
                      borderColor: isSelected ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.presetText,
                      { color: isSelected ? colors.textOnPrimary : colors.text },
                    ]}
                  >
                    {c.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      {/* Tedavi Bitiş Tarihi (Kür / Antibiyotik Süresi) */}
      <View style={[styles.endDateContainer, { borderTopColor: colors.border }]}>
        <View style={styles.endDateHeader}>
          <Ionicons name="flag-outline" size={18} color={colors.primary} />
          <Text style={[styles.endDateTitle, { color: colors.text }]}>
            {isTr ? 'Tedavi Bitiş Tarihi (Kür)' : 'Treatment End Date (Course)'}
          </Text>
        </View>
        <View style={styles.endDatePresets}>
          {endDateOptions.map(opt => {
            const isSelected = isEndDateOptionSelected(opt.days);

            return (
              <TouchableOpacity
                key={opt.label}
                activeOpacity={0.7}
                onPress={() => {
                  if (opt.days === null) {
                    onEndDateChange(null);
                  } else {
                    // Bitiş günü kapsayıcı: "7 Gün" bugün dahil 7 doz günü (yerel gün anahtarı).
                    onEndDateChange(getCourseEndDateKey(opt.days));
                  }
                }}
                style={[
                  styles.endDateChip,
                  {
                    backgroundColor: isSelected ? colors.primary : colors.inputBackground,
                    borderColor: isSelected ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.endDateChipText,
                    { color: isSelected ? colors.textOnPrimary : colors.text },
                  ]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        {endDateCaption ? (
          <Text
            style={[styles.endDateCaption, { color: colors.textSecondary }]}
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
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderRadius: 12,
    padding: 4,
    marginBottom: 12,
  },
  typeButton: {
    // 14sp etiketler tek satıra sığmaz: 2x2 ızgara (yazı ölçeği büyüdükçe sarar).
    flexBasis: '45%',
    flexGrow: 1,
    minHeight: MIN_TOUCH_TARGET,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 8,
    gap: 4,
  },
  typeButtonActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  typeLabel: {
    flexShrink: 1,
    textAlign: 'center',
    fontSize: MIN_FONT_SIZE,
  },
  subOptionContainer: {
    marginTop: 6,
    marginBottom: 10,
  },
  subOptionTitle: {
    fontSize: MIN_FONT_SIZE,
    marginBottom: 8,
  },
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  dayChip: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '600',
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  presetChip: {
    minHeight: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  presetText: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '600',
  },
  cycleChip: {
    minHeight: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 4,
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
  endDatePresets: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  endDateChip: {
    minHeight: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  endDateChipText: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '600',
  },
  endDateCaption: {
    fontSize: MIN_FONT_SIZE,
    marginTop: 8,
  },
});
