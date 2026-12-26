import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { format, startOfWeek, addDays, isSameDay } from 'date-fns';
import { tr, enUS } from 'date-fns/locale';
import { useTheme } from '../../../contexts/ThemeContext';
import { useLanguage } from '../../../contexts/LanguageContext';
import { useHaptics } from '../../../hooks/useHaptics';
import { MIN_TOUCH_TARGET } from '../../../theme/a11y';
import { getMenuColors, MENU } from '../../../theme/menu';

/**
 * 7 sütunlu şeritte gün kısaltması ve rakam sistem yazı ölçeğini en çok bu kata kadar izler;
 * %200'de "Per Cum Cts" yan yana bitişiyor, "20" daireye sığmıyordu. Şeridin dışındaki
 * metinler tam ölçeklenmeye devam eder.
 */
const STRIP_MAX_FONT_SCALE = 1.5;

interface DayStatus {
  date: Date;
  isToday: boolean;
  isSelected: boolean;
  dots: Array<'taken' | 'pending' | 'missed'>;
  /** Ekran okuyucu için "2/3 doz alındı"; o gün kayıt yoksa boş. */
  summaryLabel: string;
}

interface WeeklyCalendarStripProps {
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  medicineLogsSummary?: Record<string, { total: number; taken: number; pending: number }>;
}

export const WeeklyCalendarStrip: React.FC<WeeklyCalendarStripProps> = ({
  selectedDate,
  onSelectDate,
  medicineLogsSummary = {},
}) => {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  const { language } = useLanguage();
  const isTr = language === 'tr';
  const haptics = useHaptics();
  const locale = language === 'tr' ? tr : enUS;

  const today = new Date();
  const weekStart = startOfWeek(today, { weekStartsOn: 1 }); // Monday

  const days: DayStatus[] = Array.from({ length: 7 }).map((_, idx) => {
    const dayDate = addDays(weekStart, idx);
    const dateKey = format(dayDate, 'yyyy-MM-dd');
    const isToday = isSameDay(dayDate, today);
    const isSelected = isSameDay(dayDate, selectedDate);

    // Calculate dots based on summary or default
    const summary = medicineLogsSummary[dateKey];
    const dots: Array<'taken' | 'pending' | 'missed'> = [];

    if (summary && summary.total > 0) {
      for (let i = 0; i < Math.min(summary.taken, 3); i++) {
        dots.push('taken');
      }
      if (summary.pending > 0 && dots.length < 3) {
        dots.push(dayDate < today && !isToday ? 'missed' : 'pending');
      }
    } else if (isToday) {
      dots.push('pending');
    }

    return {
      date: dayDate,
      isToday,
      isSelected,
      dots,
      summaryLabel:
        summary && summary.total > 0
          ? isTr
            ? `${summary.taken}/${summary.total} doz alındı`
            : `${summary.taken} of ${summary.total} doses taken`
          : '',
    };
  });

  const handlePressDay = (date: Date) => {
    haptics.trigger('selection');
    onSelectDate(date);
  };

  const dotColor = { taken: colors.success, pending: colors.warning, missed: menu.danger };

  return (
    <View style={styles.container} accessibilityRole="radiogroup">
      {days.map((item, index) => {
        const dayName = format(item.date, 'EEE', { locale });
        // Capitalize first letter (e.g. "Pzt", "Sal", "Çar")
        const formattedDayName = dayName.charAt(0).toUpperCase() + dayName.slice(1, 3);
        const dayNumber = format(item.date, 'd');
        const a11yLabel = [
          format(item.date, 'd MMMM EEEE', { locale }),
          item.isToday ? (isTr ? 'bugün' : 'today') : '',
          item.summaryLabel,
        ]
          .filter(Boolean)
          .join(', ');

        return (
          <TouchableOpacity
            key={index}
            style={styles.dayItem}
            onPress={() => handlePressDay(item.date)}
            activeOpacity={0.7}
            accessibilityRole="radio"
            accessibilityState={{ checked: item.isSelected }}
            accessibilityLabel={a11yLabel}
          >
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={STRIP_MAX_FONT_SCALE}
              style={[
                styles.dayName,
                {
                  color: item.isSelected || item.isToday ? colors.primaryText : menu.secondaryText,
                  fontWeight: item.isSelected ? '700' : item.isToday ? '600' : '500',
                },
              ]}
            >
              {formattedDayName}
            </Text>

            {/* Seçili gün dolu göz; diğerleri boş. Bugün ayrıca ince halkayla işaretlenir. */}
            <View
              style={[
                styles.dayNumberCircle,
                item.isSelected
                  ? { backgroundColor: menu.eyeFill, borderColor: menu.eyeFill }
                  : item.isToday && { borderColor: menu.eyeFill },
              ]}
            >
              <Text
                maxFontSizeMultiplier={STRIP_MAX_FONT_SCALE}
                style={[
                  styles.dayNumber,
                  {
                    color: item.isSelected ? menu.onEye : menu.label,
                    fontWeight: item.isSelected ? '700' : '600',
                  },
                ]}
              >
                {dayNumber}
              </Text>
            </View>

            {/* Dots */}
            <View style={styles.dotsContainer}>
              {item.dots.map((dot, dIdx) => (
                <View key={dIdx} style={[styles.dot, { backgroundColor: dotColor[dot] }]} />
              ))}
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: 'center',
  },
  dayItem: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
    // Komşu gün etiketleri arasında nefes payı.
    paddingHorizontal: 2,
  },
  dayName: {
    fontSize: 14,
    marginBottom: 3,
  },
  dayNumberCircle: {
    // Sabit boyut yerine alt sınır: büyük rakam daireyi büyütür, taşmaz.
    minWidth: MENU.eye.day,
    minHeight: MENU.eye.day,
    paddingHorizontal: 2,
    borderRadius: MENU.radius.round,
    // Halka yeri her günde ayrılır; bugün/seçili olunca rakam kaymaz.
    borderWidth: 1.5,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 3,
  },
  dayNumber: {
    fontSize: 14,
  },
  dotsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 6,
    gap: 2.5,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
});
