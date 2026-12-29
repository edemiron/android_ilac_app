import { StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { useTheme } from '../../../contexts/ThemeContext';
import { getMenuColors, MENU } from '../../../theme/menu';
import { pillboxType } from '../../../theme/pillboxType';
import type { CalendarCopy } from '../copy';
import type { CalendarDay } from '../types';
import { COLUMN_MAX_FONT_SCALE, DAY_NUMBER_SIZE, DayNumber } from './DayNumber';
import { markOf, SlotCell } from './SlotMark';
import { Weekday, weekdayHeight } from './Weekday';

const CELL = { regular: 38, senior: 46 };
const GAP = 5;
const COLUMN_PADDING = 5;

interface WeekBoxProps {
  days: CalendarDay[];
  selectedKey: string;
  copy: CalendarCopy;
  senior: boolean;
  onSelect: (day: CalendarDay) => void;
}

/**
 * Haftalık ilaç kutusu: yedi gün, dört göz. Bir günün sütunu tek düğmedir; gözler 48 dp'den dar
 * olduğu için ayrı ayrı basılmaz, ekran okuyucu da günü bir kez okur.
 */
export function WeekBox({ days, selectedKey, copy, senior, onSelect }: WeekBoxProps) {
  const menu = getMenuColors(useTheme().colors);
  const { fontScale } = useWindowDimensions();
  const cell = senior ? CELL.senior : CELL.regular;
  const nameType = pillboxType(14, senior);
  const nameHeight = weekdayHeight(fontScale, senior);

  return (
    <View style={styles.box}>
      <View style={styles.names} importantForAccessibility="no-hide-descendants">
        <View style={{ height: nameHeight + DAY_NUMBER_SIZE }} />
        {days[0].slots.map(({ key }) => (
          <View key={key} style={[styles.name, { height: cell }]}>
            <Text
              style={[nameType, styles.nameText, { color: menu.secondaryText }]}
              maxFontSizeMultiplier={COLUMN_MAX_FONT_SCALE}
              numberOfLines={1}
            >
              {copy.slotName(key)}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.days} accessibilityRole="radiogroup">
        {days.map(day => {
          const selected = day.key === selectedKey;
          return (
            <TouchableOpacity
              key={day.key}
              style={[styles.day, selected && { backgroundColor: menu.selectedSurface }]}
              onPress={() => onSelect(day)}
              activeOpacity={0.7}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={copy.dayLabel(day)}
            >
              <View style={styles.header}>
                <View style={{ height: nameHeight }}>
                  <Weekday name={copy.weekday(day.date)} selected={selected} senior={senior} />
                </View>
                <DayNumber value={day.date.getDate()} selected={selected} isToday={day.isToday} />
              </View>
              {day.slots.map(slot => {
                const kind = markOf(slot);
                return (
                  <SlotCell
                    key={slot.key}
                    kind={kind}
                    height={cell}
                    text={
                      kind === 'partial' ? `${slot.takenCount}/${slot.doses.length}` : undefined
                    }
                  />
                );
              })}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    gap: 6,
  },
  names: {
    gap: GAP,
    paddingVertical: COLUMN_PADDING,
  },
  name: {
    justifyContent: 'center',
  },
  nameText: {
    fontWeight: '600',
  },
  days: {
    flex: 1,
    flexDirection: 'row',
  },
  day: {
    flex: 1,
    minWidth: 0,
    gap: GAP,
    paddingVertical: COLUMN_PADDING,
    paddingHorizontal: 2,
    borderRadius: MENU.radius.action,
  },
  header: {
    alignItems: 'center',
  },
});
