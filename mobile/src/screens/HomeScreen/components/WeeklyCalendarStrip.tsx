import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { format, startOfWeek, addDays, isSameDay } from 'date-fns';
import { tr, enUS } from 'date-fns/locale';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../../../contexts/ThemeContext';
import { useLanguage } from '../../../contexts/LanguageContext';
import { useHaptics } from '../../../hooks/useHaptics';
import { MIN_TOUCH_TARGET } from '../../../theme/a11y';
import { getMenuColors, MENU } from '../../../theme/menu';
import type { DaySummary, DoseState } from '../dayBox';
import { getStateLook } from '../stateLook';

/**
 * 7 sütunlu şeritte gün kısaltması ve rakam sistem yazı ölçeğini en çok bu kata kadar izler;
 * %200'de "Per Cum Cts" yan yana bitişiyor, "20" daireye sığmıyordu. Şeridin dışındaki
 * metinler tam ölçeklenmeye devam eder.
 */
const STRIP_MAX_FONT_SCALE = 1.5;

const MARK_SIZE = 14;
const NO_DOSES: DaySummary = {
  total: 0,
  taken: 0,
  skipped: 0,
  missed: 0,
  unmarked: 0,
  state: null,
};

interface DayStatus {
  date: Date;
  isToday: boolean;
  isSelected: boolean;
  /** Günün tek işareti; doz yoksa `null`. */
  state: DoseState | null;
  /** Ekran okuyucu için "2/3 doz alındı, 1 doz kaçtı"; o gün doz yoksa boş. */
  summaryLabel: string;
}

interface WeeklyCalendarStripProps {
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  /** `yyyy-MM-dd` anahtarıyla günlerin özeti. */
  summaries?: Record<string, DaySummary>;
}

export const WeeklyCalendarStrip: React.FC<WeeklyCalendarStripProps> = ({
  selectedDate,
  onSelectDate,
  summaries = {},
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

    const { total, taken, missed, unmarked, state } = summaries[dateKey] ?? NO_DOSES;

    return {
      date: dayDate,
      isToday,
      isSelected,
      state,
      summaryLabel: [
        total > 0 && (isTr ? `${taken}/${total} doz alındı` : `${taken} of ${total} doses taken`),
        missed > 0 && (isTr ? `${missed} doz kaçtı` : `${missed} missed`),
        unmarked > 0 && (isTr ? `${unmarked} doz işaretlenmedi` : `${unmarked} not marked`),
      ]
        .filter(Boolean)
        .join(', '),
    };
  });

  const handlePressDay = (date: Date) => {
    haptics.trigger('selection');
    onSelectDate(date);
  };

  return (
    <View style={styles.container} accessibilityRole="radiogroup">
      {days.map((item, index) => {
        const look = item.state && getStateLook(item.state, colors);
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
              adjustsFontSizeToFit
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

            {/* İşaret biçimiyle de ayrılır: alındı, kaçtı, atlandı; bekleyen günde boş halka. */}
            <View style={styles.mark}>
              {look &&
                (look.icon ? (
                  <Ionicons name={look.icon} size={MARK_SIZE} color={look.ink} />
                ) : (
                  <View style={[styles.waiting, { borderColor: look.ink }]} />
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
  mark: {
    height: MARK_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  waiting: {
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.5,
  },
});
