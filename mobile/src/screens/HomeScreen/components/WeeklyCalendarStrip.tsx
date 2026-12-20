import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { format, startOfWeek, addDays, isSameDay } from 'date-fns';
import { tr, enUS } from 'date-fns/locale';
import { useTheme } from '../../../contexts/ThemeContext';
import { useLanguage } from '../../../contexts/LanguageContext';
import { useHaptics } from '../../../hooks/useHaptics';
import { withAlpha } from '../../../utils/colors';
import { primaryInkOnTint } from '../../../theme/primaryTint';

/**
 * 7 sütunlu şeritte gün kısaltması ve rakam sistem yazı ölçeğini en çok bu kata kadar izler;
 * %200'de "Per Cum Cts" yan yana bitişiyor, "20" daireye sığmıyordu. Şeridin dışındaki
 * metinler tam ölçeklenmeye devam eder.
 */
const STRIP_MAX_FONT_SCALE = 1.5;
/** "Bugün" dairesinin primary ton opaklığı. */
const TODAY_TINT_ALPHA = 0.15;

interface DayStatus {
  date: Date;
  isToday: boolean;
  isSelected: boolean;
  dots: Array<'taken' | 'pending' | 'missed'>;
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
  const { colors, isDark } = useTheme();
  // "Bugün" günü: primary tonlu daire içindeki rakam AA (4,5:1) olacak şekilde türetilir.
  const todayInk = primaryInkOnTint(colors, TODAY_TINT_ALPHA, colors.background, colors.card);
  const { language } = useLanguage();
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
    };
  });

  const handlePressDay = (date: Date) => {
    haptics.trigger('selection');
    onSelectDate(date);
  };

  return (
    <View style={styles.container}>
      {days.map((item, index) => {
        const dayName = format(item.date, 'EEE', { locale });
        // Capitalize first letter (e.g. "Pzt", "Sal", "Çar")
        const formattedDayName = dayName.charAt(0).toUpperCase() + dayName.slice(1, 3);
        const dayNumber = format(item.date, 'd');

        return (
          <TouchableOpacity
            key={index}
            style={styles.dayItem}
            onPress={() => handlePressDay(item.date)}
            activeOpacity={0.7}
          >
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={STRIP_MAX_FONT_SCALE}
              style={[
                styles.dayName,
                {
                  color: item.isSelected
                    ? colors.primaryText
                    : item.isToday
                      ? colors.primaryText
                      : isDark
                        ? '#94A3B8'
                        : '#64748B',
                  fontWeight: item.isSelected ? '700' : item.isToday ? '600' : '500',
                },
              ]}
            >
              {formattedDayName}
            </Text>

            <View
              style={[
                styles.dayNumberCircle,
                item.isSelected
                  ? {
                      backgroundColor: colors.primary,
                    }
                  : item.isToday
                    ? {
                        borderWidth: 1.5,
                        borderColor: colors.primary,
                        backgroundColor: withAlpha(colors.primary, TODAY_TINT_ALPHA),
                      }
                    : {
                        backgroundColor: 'transparent',
                      },
              ]}
            >
              <Text
                maxFontSizeMultiplier={STRIP_MAX_FONT_SCALE}
                style={[
                  styles.dayNumber,
                  {
                    color: item.isSelected
                      ? colors.textOnPrimary
                      : item.isToday
                        ? todayInk
                        : isDark
                          ? '#F8FAFC'
                          : '#0F172A',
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
                <View
                  key={dIdx}
                  style={[
                    styles.dot,
                    {
                      backgroundColor:
                        dot === 'taken'
                          ? isDark
                            ? '#34D399'
                            : '#10B981'
                          : dot === 'pending'
                            ? '#F59E0B'
                            : '#EF4444',
                    },
                  ]}
                />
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
    minWidth: 32,
    minHeight: 32,
    paddingHorizontal: 2,
    borderRadius: 16,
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
