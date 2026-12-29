import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../../contexts/ThemeContext';
import { MIN_TOUCH_TARGET } from '../../../theme/a11y';
import { getMenuColors, MENU } from '../../../theme/menu';
import type { CalendarCopy } from '../copy';
import type { CalendarDay } from '../types';
import { DayNumber } from './DayNumber';
import { MINI_GAP, miniMarkOf, miniSize, MiniSlot } from './SlotMark';
import { Weekday } from './Weekday';

const WEEK_LENGTH = 7;

interface MonthBoxProps {
  /** Ayın bütün günleri, 1'inden başlayarak. */
  days: CalendarDay[];
  selectedKey: string;
  copy: CalendarCopy;
  senior: boolean;
  onSelect: (day: CalendarDay) => void;
}

/** Ay: her gün, dört gözü olan küçük bir kutu. Hafta Pazartesi başlar. */
export function MonthBox({ days, selectedKey, copy, senior, onSelect }: MonthBoxProps) {
  const menu = getMenuColors(useTheme().colors);
  const blanks = (days[0].date.getDay() + 6) % WEEK_LENGTH;
  const cells: (CalendarDay | null)[] = [...Array<null>(blanks).fill(null), ...days];
  const weeks = Array.from({ length: Math.ceil(cells.length / WEEK_LENGTH) }, (_unused, week) =>
    Array.from({ length: WEEK_LENGTH }, (_empty, day) => cells[week * WEEK_LENGTH + day] ?? null)
  );
  // Ayın ilk tam haftası; başlıktaki gün adları oradan yazılır.
  const [firstMonday] = days.filter(({ date }) => date.getDay() === 1);
  const headings = days.slice(firstMonday.date.getDate() - 1).slice(0, WEEK_LENGTH);

  return (
    <View style={styles.box}>
      <View style={styles.week} importantForAccessibility="no-hide-descendants">
        {headings.map(({ key, date }) => (
          <View key={key} style={styles.heading}>
            <Weekday name={copy.weekday(date)} senior={senior} />
          </View>
        ))}
      </View>
      <View style={styles.box} accessibilityRole="radiogroup">
        {weeks.map((week, index) => (
          <View key={index} style={styles.week}>
            {week.map((day, column) => {
              if (!day) return <View key={column} style={styles.day} />;
              const selected = day.key === selectedKey;
              return (
                <TouchableOpacity
                  key={column}
                  style={[styles.day, selected && { backgroundColor: menu.selectedSurface }]}
                  onPress={() => onSelect(day)}
                  activeOpacity={0.7}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  accessibilityLabel={copy.dayLabel(day)}
                >
                  <DayNumber value={day.date.getDate()} selected={selected} isToday={day.isToday} />
                  <View style={[styles.mini, { width: 2 * miniSize(senior) + MINI_GAP }]}>
                    {day.slots.map(slot => (
                      <MiniSlot key={slot.key} kind={miniMarkOf(slot)} senior={senior} />
                    ))}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    gap: 2,
  },
  week: {
    flexDirection: 'row',
  },
  heading: {
    flex: 1,
    alignItems: 'center',
  },
  day: {
    flex: 1,
    minWidth: 0,
    minHeight: MIN_TOUCH_TARGET,
    alignItems: 'center',
    gap: 2,
    paddingTop: 2,
    paddingBottom: 6,
    borderRadius: MENU.radius.action,
  },
  mini: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: MINI_GAP,
  },
});
